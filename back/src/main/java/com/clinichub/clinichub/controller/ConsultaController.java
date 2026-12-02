package com.clinichub.clinichub.controller;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.clinichub.clinichub.enums.MotivoCancelamento;
import com.clinichub.clinichub.model.dto.DadosAgendamentoConsulta;
import com.clinichub.clinichub.model.dto.DadosCancelamentoConsulta;
import com.clinichub.clinichub.model.dto.DadosDetalhamentoConsulta;
import com.clinichub.clinichub.model.dto.DadosRemarcacaoConsulta;
import com.clinichub.clinichub.model.entity.Usuario;
import com.clinichub.clinichub.service.ConsultaService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("consultas")
public class ConsultaController {

    private final ConsultaService consultaService;

    ConsultaController(ConsultaService consultaService) {
        this.consultaService = consultaService;
    }

    @PostMapping
    @Transactional
    public ResponseEntity<DadosDetalhamentoConsulta> agendar(
            @AuthenticationPrincipal Usuario usuario,
            @RequestBody @Valid DadosAgendamentoConsulta dados) {
        var dto = consultaService.agendar(dados, usuario);
        return ResponseEntity.ok(dto);
    }

    @GetMapping
    public ResponseEntity<Page<DadosDetalhamentoConsulta>> listar(
            @AuthenticationPrincipal Usuario usuario,
            @PageableDefault(size = 10, sort = {"data"}) Pageable paginacao) {
        var page = usuario != null
                ? consultaService.listar(paginacao, usuario)
                : consultaService.listar(paginacao);
        return ResponseEntity.ok(page);
    }

    @GetMapping("/{id}")
    public ResponseEntity<DadosDetalhamentoConsulta> detalhar(
            @PathVariable Long id,
            @AuthenticationPrincipal Usuario usuario) {
        return ResponseEntity.ok(consultaService.detalharPorId(id, usuario));
    }

    @PutMapping("/{id}/concluir")
    @Transactional
    public ResponseEntity<DadosDetalhamentoConsulta> concluir(
            @PathVariable Long id,
            @AuthenticationPrincipal Usuario usuario) {
        return ResponseEntity.ok(consultaService.concluir(id, usuario));
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<DadosDetalhamentoConsulta> remarcar(
            @PathVariable Long id,
            @AuthenticationPrincipal Usuario usuario,
            @RequestBody @Valid DadosRemarcacaoConsulta dados) {
        var dto = consultaService.remarcar(id, dados.data(), usuario);
        return ResponseEntity.ok(dto);
    }

    @DeleteMapping
    @Transactional
    public ResponseEntity<Void> cancelar(
            @AuthenticationPrincipal Usuario usuario,
            @RequestBody @Valid DadosCancelamentoConsulta dados) {
        consultaService.cancelar(dados, usuario);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<Void> cancelarPorId(
            @PathVariable Long id,
            @AuthenticationPrincipal Usuario usuario,
            @RequestParam(required = false) MotivoCancelamento motivo) {
        consultaService.cancelar(new DadosCancelamentoConsulta(id, motivo), usuario);
        return ResponseEntity.noContent().build();
    }
}
