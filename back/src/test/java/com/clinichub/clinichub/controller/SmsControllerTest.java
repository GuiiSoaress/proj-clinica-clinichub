package com.clinichub.clinichub.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.clinichub.clinichub.enums.Especialidade;
import com.clinichub.clinichub.infra.exception.SmsGatewayException;
import com.clinichub.clinichub.infra.exception.TratadorDeErros;
import com.clinichub.clinichub.model.entity.Consulta;
import com.clinichub.clinichub.model.entity.Endereco;
import com.clinichub.clinichub.model.entity.Medico;
import com.clinichub.clinichub.model.entity.Paciente;
import com.clinichub.clinichub.repository.ConsultaRepository;
import com.clinichub.clinichub.service.SmsService;

@ExtendWith(MockitoExtension.class)
class SmsControllerTest {

    @Mock
    private SmsService smsService;

    @Mock
    private ConsultaRepository consultaRepository;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        var controller = new SmsController(smsService, consultaRepository);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new TratadorDeErros())
                .build();
    }

    private Consulta consultaExemplo() {
        var end = new Endereco("Av. Paulista", "Bela Vista", "01310100", "São Paulo", "SP", "1200", null);
        var medico = new Medico(1L, "Dra Camila", "c@c.com", "11999990001", "513115", Especialidade.CARDIOLOGIA, end, true);
        var paciente = new Paciente(1L, "Maria", "m@m.com", "(11) 99999-8888", "123.456.789-01", end, true);
        return new Consulta(10L, medico, paciente, LocalDateTime.of(2027, 6, 20, 14, 0), null);
    }

    @Test
    void deveRetornar202EnfileiradaQuandoGatewayAceitarEnvio() throws Exception {
        var consulta = consultaExemplo();
        when(consultaRepository.existsById(10L)).thenReturn(true);
        when(consultaRepository.getReferenceById(10L)).thenReturn(consulta);
        when(smsService.montarTextoPadrao(eq("lembrete"), any())).thenReturn("ClinicHub: voce tem uma consulta amanha as 14:00.");
        when(smsService.enviarViaGateway("(11) 99999-8888", "ClinicHub: voce tem uma consulta amanha as 14:00."))
                .thenReturn(Map.of("id", "abc123", "status", "enfileirada", "para", "+5511999998888", "segmentos", 1));

        mockMvc.perform(post("/consultas/10/sms")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"tipo\":\"lembrete\"}"))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.id").value("abc123"))
                .andExpect(jsonPath("$.status").value("enfileirada"));
    }

    @Test
    void deveRetornar502QuandoGatewaySmsEstiverIndisponivel() throws Exception {
        var consulta = consultaExemplo();
        when(consultaRepository.existsById(10L)).thenReturn(true);
        when(consultaRepository.getReferenceById(10L)).thenReturn(consulta);
        when(smsService.enviarViaGateway(any(), any()))
                .thenThrow(new SmsGatewayException("Gateway de SMS indisponível."));

        mockMvc.perform(post("/consultas/10/sms")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"texto\":\"ClinicHub: sua consulta foi cancelada.\"}"))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.mensagem").value("Gateway de SMS indisponível."));
    }

    @Test
    void deveConsultarHistoricoDeSmsViaApi() throws Exception {
        when(smsService.listarHistorico())
                .thenReturn(Map.of("mensagens", List.of(), "totalMensagens", 0, "custoTotal", 0));

        mockMvc.perform(get("/sms/mensagens"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalMensagens").value(0));
    }
}
