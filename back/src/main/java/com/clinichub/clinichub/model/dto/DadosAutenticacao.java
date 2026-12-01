package com.clinichub.clinichub.model.dto;

import com.fasterxml.jackson.annotation.JsonAlias;

import jakarta.validation.constraints.NotBlank;

public record DadosAutenticacao(
    @NotBlank @JsonAlias("email") String login,
    @NotBlank String senha
) {
}
