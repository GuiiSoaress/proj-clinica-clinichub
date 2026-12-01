package com.clinichub.clinichub.infra.security;

public record DadosTokenJWT(String token, DadosUsuarioAutenticado usuario) {
    public DadosTokenJWT(String token) {
        this(token, null);
    }
}
