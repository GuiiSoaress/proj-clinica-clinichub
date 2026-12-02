package com.clinichub.clinichub.controller;

import java.time.LocalDateTime;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.clinichub.clinichub.infra.exception.ValidacaoException;
import com.clinichub.clinichub.model.entity.SinalVital;
import com.clinichub.clinichub.model.entity.Usuario;
import com.clinichub.clinichub.repository.ConsultaRepository;
import com.clinichub.clinichub.repository.SinalVitalRepository;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

@RestController
@RequestMapping("sinais-vitais")
public class SinalVitalController {

    private final SinalVitalRepository sinalVitalRepository;
    private final ConsultaRepository consultaRepository;

    public SinalVitalController(SinalVitalRepository sinalVitalRepository, ConsultaRepository consultaRepository) {
        this.sinalVitalRepository = sinalVitalRepository;
        this.consultaRepository = consultaRepository;
    }

    public record DadosCadastroSinalVital(
        @NotNull Long consultaId,
        @NotNull @Min(20) @Max(250) Integer frequenciaMedia,
        Integer quantidadeLeituras,
        String origem
    ) {}

    @PostMapping
    @Transactional
    public ResponseEntity<SinalVital> registrar(
            @AuthenticationPrincipal Usuario usuario,
            @RequestBody @Valid DadosCadastroSinalVital dados) {
        if (!consultaRepository.existsById(dados.consultaId())) {
            throw new ValidacaoException("Consulta não encontrada para registro de sinais vitais.");
        }
        String origem = "manual".equalsIgnoreCase(dados.origem()) ? "manual" : "bluetooth";
        int leituras = dados.quantidadeLeituras() != null && dados.quantidadeLeituras() > 0
                ? dados.quantidadeLeituras()
                : 1;

        var registro = new SinalVital(
                null,
                dados.consultaId(),
                dados.frequenciaMedia(),
                leituras,
                origem,
                usuario.getId(),
                LocalDateTime.now()
        );
        sinalVitalRepository.save(registro);
        return ResponseEntity.status(HttpStatus.CREATED).body(registro);
    }
}
