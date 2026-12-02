package com.clinichub.clinichub.model.dto;

import java.time.LocalDateTime;

import com.clinichub.clinichub.enums.Especialidade;
import com.clinichub.clinichub.enums.MotivoCancelamento;
import com.clinichub.clinichub.model.entity.Consulta;

public record DadosDetalhamentoConsulta(
    Long id,
    Long idMedico,
    String medicoNome,
    Especialidade especialidade,
    Long idPaciente,
    String pacienteNome,
    String pacienteTelefone,
    LocalDateTime data,
    String status,
    MotivoCancelamento motivoCancelamento,
    DadosSinalVitalResumo sinaisVitais
) {
    public DadosDetalhamentoConsulta(Long id, Long idMedico, Long idPaciente, LocalDateTime data) {
        this(id, idMedico, null, null, idPaciente, null, null, data, "proxima", null, null);
    }

    public DadosDetalhamentoConsulta(Consulta consulta) {
        this(consulta, null);
    }

    public DadosDetalhamentoConsulta(Consulta consulta, DadosSinalVitalResumo sinaisVitais) {
        this(
            consulta.getId(),
            consulta.getMedico().getId(),
            consulta.getMedico().getNome(),
            consulta.getMedico().getEspecialidade(),
            consulta.getPaciente().getId(),
            consulta.getPaciente().getNome(),
            consulta.getPaciente().getTelefone(),
            consulta.getData(),
            calcularStatus(consulta),
            consulta.getMotivoCancelamento(),
            sinaisVitais
        );
    }

    private static String calcularStatus(Consulta consulta) {
        if (consulta.getMotivoCancelamento() != null) {
            return "cancelada";
        }
        if (consulta.isConcluida()) {
            return "concluida";
        }
        return "proxima";
    }
}
