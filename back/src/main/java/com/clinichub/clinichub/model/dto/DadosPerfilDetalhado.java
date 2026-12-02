package com.clinichub.clinichub.model.dto;

import com.clinichub.clinichub.enums.Especialidade;
import com.clinichub.clinichub.model.entity.Endereco;
import com.clinichub.clinichub.model.entity.Medico;
import com.clinichub.clinichub.model.entity.Paciente;
import com.clinichub.clinichub.model.entity.Usuario;

public record DadosPerfilDetalhado(
    Long id,
    String nome,
    String email,
    String perfil,
    String fotoUri,
    String cpf,
    String crm,
    Especialidade especialidade,
    String telefone,
    Endereco endereco
) {
    public static DadosPerfilDetalhado deUsuario(Usuario usuario, Paciente paciente, Medico medico) {
        String perfil = usuario.getPerfil() != null ? usuario.getPerfil().name().toLowerCase() : "recepcao";
        if (paciente != null) {
            return new DadosPerfilDetalhado(
                usuario.getId(),
                paciente.getNome(),
                paciente.getEmail(),
                perfil,
                usuario.getFotoUri(),
                paciente.getCpf(),
                null,
                null,
                paciente.getTelefone(),
                paciente.getEndereco()
            );
        }
        if (medico != null) {
            return new DadosPerfilDetalhado(
                usuario.getId(),
                medico.getNome(),
                medico.getEmail(),
                perfil,
                usuario.getFotoUri() != null ? usuario.getFotoUri() : medico.getFotoUri(),
                null,
                medico.getCrm(),
                medico.getEspecialidade(),
                medico.getTelefone(),
                medico.getEndereco()
            );
        }
        return new DadosPerfilDetalhado(
            usuario.getId(),
            usuario.getNome(),
            usuario.getLogin(),
            perfil,
            usuario.getFotoUri(),
            null,
            null,
            null,
            null,
            null
        );
    }
}
