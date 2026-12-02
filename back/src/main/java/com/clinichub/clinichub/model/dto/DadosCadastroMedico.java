package com.clinichub.clinichub.model.dto;

import com.clinichub.clinichub.enums.Especialidade;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record DadosCadastroMedico(
    @NotBlank String nome,
    @NotBlank @Email String email,
    @NotBlank @Pattern(regexp = "^(?=(?:\\D*\\d){10,11}\\D*$)[\\d\\s()+-]{10,20}$", message = "Telefone inválido") String telefone,
    @NotBlank @Pattern(regexp = "\\d{4,6}") String crm,
    @NotNull Especialidade especialidade,
    @NotNull @Valid DadosEndereco endereco,
    String fotoUri,
    @NotBlank @Size(min = 6, message = "A senha provisória deve ter pelo menos 6 caracteres") String senhaProvisoria
) {
}
