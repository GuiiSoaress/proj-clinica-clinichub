package com.clinichub.clinichub.model.dto;

import com.clinichub.clinichub.enums.Especialidade;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record DadosAtualizacaoMedico(
    @NotNull Long id,
    String nome,
    @Pattern(regexp = "^(?=(?:\\D*\\d){10,11}\\D*$)[\\d\\s()+-]{10,20}$", message = "Telefone inválido") String telefone,
    DadosEndereco endereco,
    String fotoUri,
    Especialidade especialidade
) {
    public DadosAtualizacaoMedico(Long id, String nome, String telefone, DadosEndereco endereco, String fotoUri) {
        this(id, nome, telefone, endereco, fotoUri, null);
    }
}
