package com.clinichub.clinichub.model.dto;

import java.time.LocalDateTime;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotNull;

public record DadosRemarcacaoConsulta(
    @NotNull @Future LocalDateTime data
) {
}
