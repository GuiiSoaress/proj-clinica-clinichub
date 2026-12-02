package com.clinichub.clinichub.model.dto;

import java.util.List;

public record DadosHorariosMedico(
    Long medicoId,
    String data,
    List<String> disponiveis,
    List<String> ocupados
) {
}
