package com.clinichub.clinichub.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.clinichub.clinichub.model.dto.DadosItemAgendaClinica;
import com.clinichub.clinichub.service.ConsultaService;

@RestController
@RequestMapping("agenda")
public class AgendaController {

    private final ConsultaService consultaService;

    public AgendaController(ConsultaService consultaService) {
        this.consultaService = consultaService;
    }

    @GetMapping("/consultas")
    public ResponseEntity<List<DadosItemAgendaClinica>> listarAgendaClinica() {
        return ResponseEntity.ok(consultaService.listarAgendaRecepcao());
    }
}
