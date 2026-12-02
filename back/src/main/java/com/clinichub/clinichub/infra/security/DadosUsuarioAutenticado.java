package com.clinichub.clinichub.infra.security;

import com.clinichub.clinichub.model.entity.Usuario;

public record DadosUsuarioAutenticado(
    Long id,
    String nome,
    String email,
    String perfil,
    Long pacienteId,
    Long medicoId,
    String fotoUri,
    boolean precisaTrocarSenha
) {
    public DadosUsuarioAutenticado(Usuario usuario) {
        this(
            usuario.getId(),
            usuario.getNome(),
            usuario.getLogin(),
            usuario.getPerfil() != null ? usuario.getPerfil().name().toLowerCase() : "recepcao",
            usuario.getPacienteId(),
            usuario.getMedicoId(),
            usuario.getFotoUri(),
            usuario.isPrecisaTrocarSenha()
        );
    }
}
