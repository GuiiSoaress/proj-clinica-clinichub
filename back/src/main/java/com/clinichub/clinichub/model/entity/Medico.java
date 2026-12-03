package com.clinichub.clinichub.model.entity;

import com.clinichub.clinichub.enums.Especialidade;
import com.clinichub.clinichub.model.dto.DadosAtualizacaoMedico;
import com.clinichub.clinichub.model.dto.DadosCadastroMedico;

import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "medicos")
@Getter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(of = "id")
public class Medico {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nome;
    private String email;
    private String telefone;
    private String crm;

    @Enumerated(EnumType.STRING)
    private Especialidade especialidade;

    @Embedded
    private Endereco endereco;

    private Boolean ativo;

    @Column(name = "foto_uri")
    private String fotoUri;

    public Medico(
            Long id,
            String nome,
            String email,
            String telefone,
            String crm,
            Especialidade especialidade,
            Endereco endereco,
            Boolean ativo) {
        this(id, nome, email, telefone, crm, especialidade, endereco, ativo, null);
    }

    public Medico(DadosCadastroMedico dados) {
        this.ativo = true;
        this.nome = dados.nome();
        this.email = dados.email();
        this.telefone = dados.telefone();
        this.crm = dados.crm();
        this.especialidade = dados.especialidade();
        this.endereco = new Endereco(dados.endereco());
        this.fotoUri = dados.fotoUri();
    }

    public void atualizarInformacoes(DadosAtualizacaoMedico dados) {
        if (dados.nome() != null) {
            if (dados.nome().isBlank())
                throw new IllegalArgumentException("Nome não pode estar em branco.");
            this.nome = dados.nome();
        }
        if (dados.telefone() != null) {
            if (dados.telefone().isBlank())
                throw new IllegalArgumentException("Telefone não pode estar em branco.");
            this.telefone = dados.telefone();
        }
        if (dados.endereco() != null) {
            this.endereco.atualizarInformacoes(dados.endereco());
        }
        if (dados.especialidade() != null) {
            this.especialidade = dados.especialidade();
        }
        if (dados.fotoUri() != null) {
            this.fotoUri = dados.fotoUri().isBlank() ? null : dados.fotoUri();
        }
    }

    public void atualizarFoto(String fotoUri) {
        this.fotoUri = (fotoUri != null && !fotoUri.isBlank()) ? fotoUri : null;
    }

    public void excluir() {
        this.ativo = false;
    }
}
