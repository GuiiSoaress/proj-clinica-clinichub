package com.clinichub.clinichub.model.dto;

import java.time.LocalDateTime;

import com.clinichub.clinichub.model.entity.SinalVital;

public record DadosSinalVitalResumo(
    Integer frequenciaMedia,
    Integer quantidadeLeituras,
    String origem,
    LocalDateTime registradoEm
) {
    public DadosSinalVitalResumo(SinalVital sinal) {
        this(
            sinal.getFrequenciaMedia(),
            sinal.getQuantidadeLeituras(),
            sinal.getOrigem(),
            sinal.getRegistradoEm()
        );
    }
}
