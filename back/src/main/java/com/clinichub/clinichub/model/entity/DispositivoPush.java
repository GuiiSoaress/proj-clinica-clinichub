package com.clinichub.clinichub.model.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "dispositivos_push")
@Getter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(of = "id")
public class DispositivoPush {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String token;

    @Column(name = "usuario_id")
    private Long usuarioId;

    private String plataforma;
    private String modelo;

    @Column(name = "registrado_em")
    private LocalDateTime registradoEm;

    public void atualizar(Long usuarioId, String plataforma, String modelo) {
        this.usuarioId = usuarioId;
        this.plataforma = plataforma;
        this.modelo = modelo;
        this.registradoEm = LocalDateTime.now();
    }
}
