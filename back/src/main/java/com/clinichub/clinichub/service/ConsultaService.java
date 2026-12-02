package com.clinichub.clinichub.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import com.clinichub.clinichub.enums.MotivoCancelamento;
import com.clinichub.clinichub.enums.PerfilUsuario;
import com.clinichub.clinichub.infra.exception.ValidacaoException;
import com.clinichub.clinichub.model.dto.DadosAgendamentoConsulta;
import com.clinichub.clinichub.model.dto.DadosCancelamentoConsulta;
import com.clinichub.clinichub.model.dto.DadosDetalhamentoConsulta;
import com.clinichub.clinichub.model.dto.DadosItemAgendaClinica;
import com.clinichub.clinichub.model.dto.DadosSinalVitalResumo;
import com.clinichub.clinichub.model.entity.Consulta;
import com.clinichub.clinichub.model.entity.Medico;
import com.clinichub.clinichub.model.entity.Usuario;
import com.clinichub.clinichub.repository.ConsultaRepository;
import com.clinichub.clinichub.repository.MedicoRepository;
import com.clinichub.clinichub.repository.PacienteRepository;
import com.clinichub.clinichub.repository.SinalVitalRepository;
import com.clinichub.clinichub.service.validacoes.agendamento.ValidadorAgendamentoDeConsulta;
import com.clinichub.clinichub.service.validacoes.cancelamento.ValidadorCancelamentoDeConsulta;

@Service
public class ConsultaService {

    private final ConsultaRepository consultaRepository;
    private final MedicoRepository medicoRepository;
    private final PacienteRepository pacienteRepository;
    private final SinalVitalRepository sinalVitalRepository;
    private final SmsService smsService;
    private final List<ValidadorAgendamentoDeConsulta> validadoresAgendamento;
    private final List<ValidadorCancelamentoDeConsulta> validadoresCancelamento;

    ConsultaService(
            ConsultaRepository consultaRepository,
            MedicoRepository medicoRepository,
            PacienteRepository pacienteRepository,
            List<ValidadorAgendamentoDeConsulta> validadoresAgendamento,
            List<ValidadorCancelamentoDeConsulta> validadoresCancelamento
    ) {
        this(consultaRepository, medicoRepository, pacienteRepository, null, null, validadoresAgendamento, validadoresCancelamento);
    }

    ConsultaService(
            ConsultaRepository consultaRepository,
            MedicoRepository medicoRepository,
            PacienteRepository pacienteRepository,
            SinalVitalRepository sinalVitalRepository,
            List<ValidadorAgendamentoDeConsulta> validadoresAgendamento,
            List<ValidadorCancelamentoDeConsulta> validadoresCancelamento
    ) {
        this(consultaRepository, medicoRepository, pacienteRepository, sinalVitalRepository, null, validadoresAgendamento, validadoresCancelamento);
    }

    @Autowired
    public ConsultaService(
            ConsultaRepository consultaRepository,
            MedicoRepository medicoRepository,
            PacienteRepository pacienteRepository,
            SinalVitalRepository sinalVitalRepository,
            SmsService smsService,
            List<ValidadorAgendamentoDeConsulta> validadoresAgendamento,
            List<ValidadorCancelamentoDeConsulta> validadoresCancelamento
    ) {
        this.consultaRepository = consultaRepository;
        this.medicoRepository = medicoRepository;
        this.pacienteRepository = pacienteRepository;
        this.sinalVitalRepository = sinalVitalRepository;
        this.smsService = smsService;
        this.validadoresAgendamento = validadoresAgendamento;
        this.validadoresCancelamento = validadoresCancelamento;
    }

    public DadosDetalhamentoConsulta agendar(DadosAgendamentoConsulta dados) {
        return agendar(dados, null);
    }

    public DadosDetalhamentoConsulta agendar(DadosAgendamentoConsulta dados, Usuario usuario) {
        Long idPaciente = (temUsuario(usuario) && usuario.getPerfil() == PerfilUsuario.PACIENTE)
                ? usuario.getPacienteId()
                : dados.idPaciente();

        if (idPaciente == null || !pacienteRepository.existsById(idPaciente)) {
            throw new ValidacaoException("Id do paciente informado não existe!");
        }
        if (dados.idMedico() != null && !medicoRepository.existsById(dados.idMedico())) {
            throw new ValidacaoException("Id do médico informado não existe!");
        }

        var dadosEfetivos = new DadosAgendamentoConsulta(
                dados.idMedico(), idPaciente, dados.data(), dados.especialidade());
        validadoresAgendamento.forEach(v -> v.validar(dadosEfetivos));

        var paciente = pacienteRepository.getReferenceById(idPaciente);
        var medico = escolherMedico(dadosEfetivos);

        var consulta = new Consulta(medico, paciente, dadosEfetivos.data());
        consultaRepository.save(consulta);

        return detalhar(consulta);
    }

    public Page<DadosDetalhamentoConsulta> listar(Pageable paginacao) {
        return consultaRepository.findAllByMotivoCancelamentoIsNull(paginacao)
                .map(this::detalhar);
    }

    public Page<DadosDetalhamentoConsulta> listar(Pageable paginacao, Usuario usuario) {
        if (!temUsuario(usuario) || usuario.getPerfil() == PerfilUsuario.RECEPCAO) {
            return consultaRepository.findAll(paginacao).map(this::detalhar);
        }
        if (usuario.getPerfil() == PerfilUsuario.PACIENTE) {
            if (usuario.getPacienteId() == null) {
                return Page.empty(paginacao);
            }
            return consultaRepository.findAllByPacienteId(usuario.getPacienteId(), paginacao)
                    .map(this::detalhar);
        }
        if (usuario.getMedicoId() == null) {
            return Page.empty(paginacao);
        }
        return consultaRepository.findAllByMedicoId(usuario.getMedicoId(), paginacao)
                .map(this::detalhar);
    }

    public DadosDetalhamentoConsulta detalharPorId(Long idConsulta, Usuario usuario) {
        if (!consultaRepository.existsById(idConsulta)) {
            throw new ValidacaoException("Id da consulta informado não existe!");
        }
        var consulta = consultaRepository.getReferenceById(idConsulta);
        if (temUsuario(usuario)) {
            if (usuario.getPerfil() == PerfilUsuario.PACIENTE
                    && !consulta.getPaciente().getId().equals(usuario.getPacienteId())) {
                throw new AccessDeniedException("Você só pode visualizar suas próprias consultas.");
            }
            if (usuario.getPerfil() == PerfilUsuario.MEDICO
                    && !consulta.getMedico().getId().equals(usuario.getMedicoId())) {
                throw new AccessDeniedException("Você só pode visualizar consultas da sua própria agenda.");
            }
        }
        return detalhar(consulta);
    }

    public DadosDetalhamentoConsulta concluir(Long idConsulta, Usuario usuario) {
        if (!consultaRepository.existsById(idConsulta)) {
            throw new ValidacaoException("Id da consulta informado não existe!");
        }
        var consulta = consultaRepository.getReferenceById(idConsulta);
        if (temUsuario(usuario)) {
            if (usuario.getPerfil() != PerfilUsuario.MEDICO
                    || !consulta.getMedico().getId().equals(usuario.getMedicoId())) {
                throw new AccessDeniedException("Somente o médico responsável pode concluir esta consulta.");
            }
        }
        if (consulta.getMotivoCancelamento() != null) {
            throw new ValidacaoException("Não é possível concluir uma consulta cancelada!");
        }
        if (consulta.isConcluida()) {
            throw new ValidacaoException("Consulta já foi marcada como concluída!");
        }
        consulta.concluir();
        return detalhar(consulta);
    }

    public DadosDetalhamentoConsulta remarcar(Long idConsulta, LocalDateTime novaData, Usuario usuario) {
        if (!consultaRepository.existsById(idConsulta)) {
            throw new ValidacaoException("Id da consulta informado não existe!");
        }
        var consulta = consultaRepository.getReferenceById(idConsulta);
        if (consulta.getMotivoCancelamento() != null) {
            throw new ValidacaoException("Não é possível remarcar uma consulta cancelada!");
        }
        if (consulta.isConcluida()) {
            throw new ValidacaoException("Não é possível remarcar uma consulta concluída!");
        }
        if (temUsuario(usuario) && usuario.getPerfil() == PerfilUsuario.PACIENTE
                && !consulta.getPaciente().getId().equals(usuario.getPacienteId())) {
            throw new AccessDeniedException("Você só pode remarcar suas próprias consultas.");
        }

        var dadosValidacao = new DadosAgendamentoConsulta(
                consulta.getMedico().getId(),
                consulta.getPaciente().getId(),
                novaData,
                consulta.getMedico().getEspecialidade()
        );
        // Roda regras gerais de funcionamento, antecedência e ativos;
        // checagens de conflito ignoram a própria consulta remarcada.
        for (var v : validadoresAgendamento) {
            String nome = v.getClass().getSimpleName();
            if ("ValidadorPacienteSemOutraConsultaNoDia".equals(nome)) {
                var primeiro = novaData.withHour(7);
                var ultimo = novaData.withHour(18);
                if (consultaRepository.existsByPacienteIdAndDataBetweenAndMotivoCancelamentoIsNullAndIdNot(
                        consulta.getPaciente().getId(), primeiro, ultimo, idConsulta)) {
                    throw new ValidacaoException("Paciente já possui uma consulta agendada nesse dia!");
                }
            } else if ("ValidadorMedicoComOutraConsultaNoMesmoHorario".equals(nome)) {
                if (consultaRepository.existsByMedicoIdAndDataGreaterThanAndDataLessThanAndMotivoCancelamentoIsNullAndIdNot(
                        consulta.getMedico().getId(), novaData.minusHours(1), novaData.plusHours(1), idConsulta)) {
                    throw new ValidacaoException("Médico já possui outra consulta agendada nesse mesmo horário!");
                }
            } else {
                v.validar(dadosValidacao);
            }
        }

        consulta.remarcar(novaData);
        if (smsService != null && consulta.getPaciente() != null) {
            smsService.notificarSilenciosamente(consulta.getPaciente().getTelefone(), "remarcacao", novaData);
        }
        return detalhar(consulta);
    }

    public void cancelar(DadosCancelamentoConsulta dados) {
        cancelar(dados, null);
    }

    public void cancelar(DadosCancelamentoConsulta dados, Usuario usuario) {
        if (!consultaRepository.existsById(dados.idConsulta())) {
            throw new ValidacaoException("Id da consulta informado não existe!");
        }

        var consulta = consultaRepository.getReferenceById(dados.idConsulta());
        if (consulta.getMotivoCancelamento() != null) {
            throw new ValidacaoException("Consulta já foi cancelada!");
        }
        if (consulta.isConcluida()) {
            throw new ValidacaoException("Não é possível cancelar uma consulta concluída!");
        }

        if (temUsuario(usuario)) {
            if (usuario.getPerfil() == PerfilUsuario.PACIENTE
                    && !consulta.getPaciente().getId().equals(usuario.getPacienteId())) {
                throw new AccessDeniedException("Você só pode cancelar suas próprias consultas.");
            }
            if (usuario.getPerfil() == PerfilUsuario.MEDICO
                    && !consulta.getMedico().getId().equals(usuario.getMedicoId())) {
                throw new AccessDeniedException("Você só pode cancelar consultas da sua própria agenda.");
            }
        }

        // Antecedência de 24h aplicada para o paciente (recepção e médico têm autonomia operacional).
        if (!temUsuario(usuario) || usuario.getPerfil() == PerfilUsuario.PACIENTE) {
            validadoresCancelamento.forEach(v -> v.validar(dados));
        }

        MotivoCancelamento motivo = dados.motivo();
        if (motivo == null) {
            motivo = temUsuario(usuario) && usuario.getPerfil() == PerfilUsuario.MEDICO
                    ? MotivoCancelamento.MEDICO_CANCELOU
                    : temUsuario(usuario) && usuario.getPerfil() == PerfilUsuario.RECEPCAO
                            ? MotivoCancelamento.OUTROS
                            : MotivoCancelamento.PACIENTE_DESISTIU;
        }
        consulta.cancelar(motivo);
        if (smsService != null && consulta.getPaciente() != null && temUsuario(usuario)
                && (usuario.getPerfil() == PerfilUsuario.MEDICO || usuario.getPerfil() == PerfilUsuario.RECEPCAO)) {
            smsService.notificarSilenciosamente(consulta.getPaciente().getTelefone(), "cancelamento", consulta.getData());
        }
    }

    private static boolean temUsuario(Usuario usuario) {
        return usuario != null && usuario.getId() != null;
    }

    public List<DadosItemAgendaClinica> listarAgendaRecepcao() {
        return consultaRepository.findAllByMotivoCancelamentoIsNullAndConcluidaFalse()
                .stream()
                .map(DadosItemAgendaClinica::new)
                .toList();
    }

    private DadosDetalhamentoConsulta detalhar(Consulta consulta) {
        DadosSinalVitalResumo resumo = null;
        if (sinalVitalRepository != null && consulta.getId() != null) {
            resumo = sinalVitalRepository.findTopByConsultaIdOrderByRegistradoEmDesc(consulta.getId())
                    .map(DadosSinalVitalResumo::new)
                    .orElse(null);
        }
        return new DadosDetalhamentoConsulta(consulta, resumo);
    }

    private Medico escolherMedico(DadosAgendamentoConsulta dados) {
        if (dados.idMedico() != null) {
            return medicoRepository.getReferenceById(dados.idMedico());
        }

        var medicosDisponiveis = medicoRepository.buscarMedicosDisponiveisNaData(
                dados.especialidade(),
                dados.data().minusHours(1),
                dados.data().plusHours(1)
        );

        if (medicosDisponiveis.isEmpty()) {
            throw new ValidacaoException("Não existe médico disponível nessa data!");
        }

        var indiceAleatorio = ThreadLocalRandom.current().nextInt(medicosDisponiveis.size());
        return medicosDisponiveis.get(indiceAleatorio);
    }
}
