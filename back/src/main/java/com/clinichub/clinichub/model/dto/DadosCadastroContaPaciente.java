package com.clinichub.clinichub.model.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record DadosCadastroContaPaciente(
    @NotBlank String nome,
    @NotBlank @Email String email,
    @NotBlank @Size(min = 6, message = "A senha deve ter pelo menos 6 caracteres") String senha,
    @NotBlank @Pattern(regexp = "^(?=(?:\\D*\\d){10,11}\\D*$)[\\d\\s()+-]{10,20}$", message = "Telefone inválido") String telefone,
    @NotBlank @Pattern(regexp = "\\d{3}\\.?\\d{3}\\.?\\d{3}\\-?\\d{2}", message = "CPF inválido") String cpf,
    @NotNull @Valid DadosEndereco endereco
) {
}
