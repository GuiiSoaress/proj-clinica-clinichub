package com.clinichub.clinichub.model.entity;

import java.util.Collection;
import java.util.List;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import com.clinichub.clinichub.enums.PerfilUsuario;

import jakarta.persistence.Column;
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
@Table(name = "usuarios")
@Getter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(of = "id")
public class Usuario implements UserDetails {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String login;
    private String senha;
    private String nome;

    @Enumerated(EnumType.STRING)
    private PerfilUsuario perfil;

    @Column(name = "paciente_id")
    private Long pacienteId;

    @Column(name = "medico_id")
    private Long medicoId;

    @Column(name = "foto_uri")
    private String fotoUri;

    @Column(name = "precisa_trocar_senha")
    private Boolean precisaTrocarSenha = false;

    private Boolean ativo = true;

    public Usuario(Long id, String login, String senha) {
        this(id, login, senha, "Recepção", PerfilUsuario.RECEPCAO, null, null, null, false, true);
    }

    public Usuario(
            Long id,
            String login,
            String senha,
            String nome,
            PerfilUsuario perfil,
            Long pacienteId,
            Long medicoId,
            String fotoUri) {
        this(id, login, senha, nome, perfil, pacienteId, medicoId, fotoUri, false, true);
    }

    public void atualizarFoto(String fotoUri) {
        this.fotoUri = fotoUri;
    }

    public void atualizarNome(String nome) {
        if (nome != null && !nome.isBlank()) {
            this.nome = nome;
        }
    }

    public boolean isPrecisaTrocarSenha() {
        return Boolean.TRUE.equals(precisaTrocarSenha);
    }

    public void alterarSenha(String novaSenhaCodificada) {
        this.senha = novaSenhaCodificada;
        this.precisaTrocarSenha = false;
    }

    public void desativar() {
        this.ativo = false;
    }

    @Override
    public boolean isEnabled() {
        return !Boolean.FALSE.equals(ativo);
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        var papel = perfil != null ? perfil.name() : PerfilUsuario.RECEPCAO.name();
        return List.of(new SimpleGrantedAuthority("ROLE_" + papel));
    }

    @Override
    public String getPassword() {
        return senha;
    }

    @Override
    public String getUsername() {
        return login;
    }
}
