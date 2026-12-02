package com.clinichub.clinichub.controller;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.clinichub.clinichub.enums.PerfilUsuario;
import com.clinichub.clinichub.infra.exception.ValidacaoException;
import com.clinichub.clinichub.model.entity.Usuario;
import com.clinichub.clinichub.repository.ConsultaRepository;
import com.clinichub.clinichub.service.SmsService;

@RestController
public class SmsController {

    private final SmsService smsService;
    private final ConsultaRepository consultaRepository;

    public SmsController(SmsService smsService, ConsultaRepository consultaRepository) {
        this.smsService = smsService;
        this.consultaRepository = consultaRepository;
    }

    public record DadosEnvioSms(String tipo, String texto, String para) {}

    @PostMapping("/consultas/{id}/sms")
    public ResponseEntity<Map<String, Object>> enviarSmsConsulta(
            @PathVariable Long id,
            @AuthenticationPrincipal Usuario usuario,
            @RequestBody(required = false) DadosEnvioSms dados) {
        if (!consultaRepository.existsById(id)) {
            throw new ValidacaoException("Id da consulta informado não existe!");
        }
        var consulta = consultaRepository.getReferenceById(id);

        if (usuario != null && usuario.getId() != null) {
            if (usuario.getPerfil() == PerfilUsuario.PACIENTE) {
                throw new AccessDeniedException("Pacientes não podem disparar SMS pelo servidor da clínica.");
            }
            if (usuario.getPerfil() == PerfilUsuario.MEDICO
                    && !consulta.getMedico().getId().equals(usuario.getMedicoId())) {
                throw new AccessDeniedException("Você só pode enviar SMS para consultas da sua própria agenda.");
            }
        }

        String para = (dados != null && dados.para() != null && !dados.para().isBlank())
                ? dados.para()
                : consulta.getPaciente().getTelefone();
        String tipo = (dados != null && dados.tipo() != null && !dados.tipo().isBlank())
                ? dados.tipo()
                : (consulta.getMotivoCancelamento() != null ? "cancelamento" : "confirmacao");
        String texto = (dados != null && dados.texto() != null && !dados.texto().isBlank())
                ? dados.texto()
                : smsService.montarTextoPadrao(tipo, consulta.getData());

        var resultado = smsService.enviarViaGateway(para, texto);
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(resultado);
    }

    @GetMapping("/sms/mensagens")
    public ResponseEntity<Map<String, Object>> listarHistorico() {
        return ResponseEntity.ok(smsService.listarHistorico());
    }

    @GetMapping("/sms/mensagens/{id}")
    public ResponseEntity<Map<String, Object>> consultarStatus(@PathVariable String id) {
        return ResponseEntity.ok(smsService.consultarMensagem(id));
    }
}
