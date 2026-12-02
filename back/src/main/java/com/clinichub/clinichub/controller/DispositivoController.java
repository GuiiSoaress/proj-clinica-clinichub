package com.clinichub.clinichub.controller;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.clinichub.clinichub.model.entity.DispositivoPush;
import com.clinichub.clinichub.model.entity.Usuario;
import com.clinichub.clinichub.repository.DispositivoPushRepository;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;

@RestController
@RequestMapping("dispositivos")
public class DispositivoController {

    private final DispositivoPushRepository repository;

    public DispositivoController(DispositivoPushRepository repository) {
        this.repository = repository;
    }

    public record DadosRegistroDispositivo(
        @NotBlank String token,
        String plataforma,
        String modelo
    ) {}

    @PostMapping
    @Transactional
    public ResponseEntity<Map<String, Object>> registrar(
            @AuthenticationPrincipal Usuario usuario,
            @RequestBody @Valid DadosRegistroDispositivo dados) {
        String plataforma = dados.plataforma() != null ? dados.plataforma() : "desconhecida";
        var dispositivo = repository.findByToken(dados.token())
                .map(existente -> {
                    existente.atualizar(usuario.getId(), plataforma, dados.modelo());
                    return existente;
                })
                .orElseGet(() -> repository.save(new DispositivoPush(
                        null,
                        dados.token(),
                        usuario.getId(),
                        plataforma,
                        dados.modelo(),
                        LocalDateTime.now()
                )));
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("sucesso", true, "dispositivo", dispositivo));
    }

    @GetMapping
    public ResponseEntity<List<DispositivoPush>> listar(@AuthenticationPrincipal Usuario usuario) {
        return ResponseEntity.ok(repository.findAllByUsuarioId(usuario.getId()));
    }
}
