package com.clinichub.clinichub.service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.clinichub.clinichub.infra.exception.SmsGatewayException;
import com.clinichub.clinichub.infra.exception.ValidacaoException;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

@Service
public class SmsService {

    private static final Logger log = LoggerFactory.getLogger(SmsService.class);
    private static final DateTimeFormatter DATA_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter HORA_FMT = DateTimeFormatter.ofPattern("HH:mm");
    private static final ObjectMapper MAPPER = new ObjectMapper();

    private final String gatewayUrl;
    private final HttpClient httpClient;

    public SmsService(@Value("${sms.gateway.url:http://localhost:3002}") String gatewayUrl) {
        this.gatewayUrl = gatewayUrl != null ? gatewayUrl.replaceAll("/+$", "") : "http://localhost:3002";
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .build();
    }

    public String normalizarNumeroE164(String numero) {
        String bruto = numero == null ? "" : numero.trim();
        boolean temMais = bruto.startsWith("+");
        String digitos = bruto.replaceAll("\\D", "");
        if (digitos.isEmpty()) {
            throw new ValidacaoException("Telefone do destinatário não informado.");
        }

        if (!temMais) {
            if ((digitos.length() == 11 || digitos.length() == 12) && digitos.startsWith("0")) {
                digitos = digitos.substring(1);
            }
            if (digitos.length() == 10 || digitos.length() == 11) {
                digitos = "55" + digitos;
            }
        }

        String e164 = "+" + digitos;
        if (!e164.matches("^\\+\\d{10,15}$")) {
            throw new ValidacaoException("Número inválido para SMS. Use o formato internacional, ex.: +5511999998888.");
        }
        return e164;
    }

    // Modelos sem acento (GSM-7 = 160 chars) e sem dado clinico (LGPD na tela bloqueada).
    public String montarTextoPadrao(String tipo, LocalDateTime data) {
        String dataStr = data != null ? data.format(DATA_FMT) : "";
        String horaStr = data != null ? data.format(HORA_FMT) : "";
        String chave = tipo == null ? "confirmacao" : tipo.trim().toLowerCase();

        return switch (chave) {
            case "lembrete" -> String.format(
                    "ClinicHub: voce tem uma consulta amanha as %s. Responda SIM para confirmar ou ligue (11) 3254-7000.",
                    horaStr);
            case "cancelamento" -> String.format(
                    "ClinicHub: sua consulta de %s as %s foi cancelada. Ligue (11) 3254-7000 para remarcar.",
                    dataStr, horaStr);
            case "remarcacao" -> String.format(
                    "ClinicHub: sua consulta foi remarcada para %s as %s. Duvidas, ligue (11) 3254-7000.",
                    dataStr, horaStr);
            default -> String.format(
                    "ClinicHub: sua consulta foi confirmada para %s as %s. Duvidas, ligue (11) 3254-7000.",
                    dataStr, horaStr);
        };
    }

    public int contarSegmentos(String texto) {
        if (texto == null || texto.isEmpty()) {
            return 1;
        }
        return Math.max(1, (int) Math.ceil(texto.length() / 160.0));
    }

    public Map<String, Object> enviarViaGateway(String para, String texto) {
        if (texto == null || texto.isBlank()) {
            throw new ValidacaoException("O texto do SMS não pode ficar em branco.");
        }
        String numeroNormalizado = normalizarNumeroE164(para);
        String payload = MAPPER.writeValueAsString(Map.of("para", numeroNormalizado, "texto", texto.trim()));

        HttpResponse<String> resp = executarHttp(HttpRequest.newBuilder()
                .uri(URI.create(gatewayUrl + "/mensagens"))
                .timeout(Duration.ofSeconds(10))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(payload))
                .build());

        Map<String, Object> corpo = lerJsonMapa(resp.body());
        if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
            String msg = corpo != null && corpo.get("erro") != null
                    ? String.valueOf(corpo.get("erro"))
                    : "Gateway SMS recusou o envio (HTTP " + resp.statusCode() + ").";
            throw new SmsGatewayException(msg);
        }

        Map<String, Object> resultado = new LinkedHashMap<>();
        resultado.put("id", corpo != null ? corpo.get("id") : null);
        resultado.put("status", corpo != null && corpo.get("status") != null ? corpo.get("status") : "enfileirada");
        resultado.put("para", numeroNormalizado);
        resultado.put("texto", texto.trim());
        resultado.put("segmentos", contarSegmentos(texto.trim()));
        return resultado;
    }

    public void notificarSilenciosamente(String telefone, String tipo, LocalDateTime data) {
        if (telefone == null || telefone.isBlank()) {
            return;
        }
        try {
            String texto = montarTextoPadrao(tipo, data);
            enviarViaGateway(telefone, texto);
        } catch (RuntimeException ex) {
            log.warn("Aviso automático por SMS ({}) não enviado: {}", tipo, ex.getMessage());
        }
    }

    public Map<String, Object> listarHistorico() {
        HttpResponse<String> resp = executarHttp(HttpRequest.newBuilder()
                .uri(URI.create(gatewayUrl + "/mensagens"))
                .timeout(Duration.ofSeconds(8))
                .GET()
                .build());
        if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
            throw new SmsGatewayException("Não foi possível consultar o histórico de SMS.");
        }
        Map<String, Object> mapa = lerJsonMapa(resp.body());
        return mapa != null ? mapa : Map.of("mensagens", java.util.List.of(), "totalMensagens", 0, "custoTotal", 0);
    }

    public Map<String, Object> consultarMensagem(String id) {
        HttpResponse<String> resp = executarHttp(HttpRequest.newBuilder()
                .uri(URI.create(gatewayUrl + "/mensagens/" + id))
                .timeout(Duration.ofSeconds(8))
                .GET()
                .build());
        Map<String, Object> mapa = lerJsonMapa(resp.body());
        if (resp.statusCode() == 404) {
            throw new ValidacaoException("Mensagem SMS não encontrada.");
        }
        if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
            throw new SmsGatewayException("Falha ao consultar status do SMS.");
        }
        return mapa != null ? mapa : Map.of();
    }

    private HttpResponse<String> executarHttp(HttpRequest request) {
        try {
            return httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new SmsGatewayException("Comunicação com o gateway de SMS interrompida.");
        } catch (Exception ex) {
            throw new SmsGatewayException("Gateway de SMS indisponível. Verifique se está rodando na porta configurada.");
        }
    }

    private static Map<String, Object> lerJsonMapa(String body) {
        if (body == null || body.isBlank()) {
            return null;
        }
        try {
            return MAPPER.readValue(body, new TypeReference<Map<String, Object>>() {});
        } catch (Exception ex) {
            return null;
        }
    }
}
