package com.clinichub.clinichub.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.clinichub.clinichub.infra.security.DadosTokenJWT;
import com.clinichub.clinichub.infra.security.DadosUsuarioAutenticado;
import com.clinichub.clinichub.infra.security.TokenService;
import com.clinichub.clinichub.model.dto.DadosAutenticacao;
import com.clinichub.clinichub.model.entity.Usuario;
import com.clinichub.clinichub.repository.UsuarioRepository;

import jakarta.validation.Valid;

@RestController
public class AutenticacaoController {

    private final AuthenticationManager manager;
    private final TokenService tokenService;
    private final UsuarioRepository usuarioRepository;

    public AutenticacaoController(
            AuthenticationManager manager,
            TokenService tokenService,
            UsuarioRepository usuarioRepository) {
        this.manager = manager;
        this.tokenService = tokenService;
        this.usuarioRepository = usuarioRepository;
    }

    @PostMapping("/login")
    public ResponseEntity<DadosTokenJWT> efetuarLogin(@RequestBody @Valid DadosAutenticacao dados) {
        var authenticationToken = new UsernamePasswordAuthenticationToken(dados.login(), dados.senha());
        var authentication = manager.authenticate(authenticationToken);
        var usuario = (Usuario) authentication.getPrincipal();
        var tokenJWT = tokenService.gerarToken(usuario);
        return ResponseEntity.ok(new DadosTokenJWT(tokenJWT, new DadosUsuarioAutenticado(usuario)));
    }

    @GetMapping("/perfil")
    public ResponseEntity<DadosUsuarioAutenticado> perfil(@AuthenticationPrincipal Usuario usuario) {
        return ResponseEntity.ok(new DadosUsuarioAutenticado(usuario));
    }

    @PutMapping("/perfil/foto")
    @Transactional
    public ResponseEntity<DadosUsuarioAutenticado> atualizarFoto(
            @AuthenticationPrincipal Usuario usuario,
            @RequestBody Map<String, String> corpo) {
        var salvo = usuarioRepository.getReferenceById(usuario.getId());
        salvo.atualizarFoto(corpo.get("fotoUri"));
        return ResponseEntity.ok(new DadosUsuarioAutenticado(salvo));
    }
}
