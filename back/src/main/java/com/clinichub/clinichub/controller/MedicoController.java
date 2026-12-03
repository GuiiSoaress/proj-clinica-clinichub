package com.clinichub.clinichub.controller;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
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
import org.springframework.web.util.UriComponentsBuilder;

import com.clinichub.clinichub.enums.PerfilUsuario;
import com.clinichub.clinichub.infra.exception.ValidacaoException;
import com.clinichub.clinichub.model.dto.DadosAtualizacaoMedico;
import com.clinichub.clinichub.model.dto.DadosCadastroMedico;
import com.clinichub.clinichub.model.dto.DadosDetalhamentoMedico;
import com.clinichub.clinichub.model.dto.DadosHorariosMedico;
import com.clinichub.clinichub.model.dto.DadosListagemMedico;
import com.clinichub.clinichub.model.entity.Medico;
import com.clinichub.clinichub.model.entity.Usuario;
import com.clinichub.clinichub.repository.ConsultaRepository;
import com.clinichub.clinichub.repository.MedicoRepository;
import com.clinichub.clinichub.repository.UsuarioRepository;

import jakarta.validation.Valid;

@RestController
@RequestMapping("medicos")
public class MedicoController {

    private static final DateTimeFormatter HORA_FMT = DateTimeFormatter.ofPattern("HH:mm");

    private final MedicoRepository medicoRepository;
    private final ConsultaRepository consultaRepository;
    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    MedicoController(MedicoRepository medicoRepository) {
        this(medicoRepository, null, null, null);
    }

    MedicoController(MedicoRepository medicoRepository, ConsultaRepository consultaRepository) {
        this(medicoRepository, consultaRepository, null, null);
    }

    @Autowired
    public MedicoController(
            MedicoRepository medicoRepository,
            ConsultaRepository consultaRepository,
            UsuarioRepository usuarioRepository,
            PasswordEncoder passwordEncoder) {
        this.medicoRepository = medicoRepository;
        this.consultaRepository = consultaRepository;
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping
    @Transactional
    public ResponseEntity<DadosDetalhamentoMedico> cadastrar(
            @RequestBody @Valid DadosCadastroMedico dados,
            UriComponentsBuilder uriBuilder) {
        if (medicoRepository.existsByEmail(dados.email())) {
            throw new ValidacaoException("Já existe um médico cadastrado com este e-mail.");
        }
        if (medicoRepository.existsByCrm(dados.crm())) {
            throw new ValidacaoException("Já existe um médico cadastrado com este CRM.");
        }
        if (usuarioRepository != null && usuarioRepository.existsByLogin(dados.email())) {
            throw new ValidacaoException("Já existe uma conta de acesso com este e-mail.");
        }

        var medico = new Medico(dados);
        medicoRepository.save(medico);

        if (usuarioRepository != null && passwordEncoder != null) {
            var usuarioMedico = new Usuario(
                    null,
                    medico.getEmail(),
                    passwordEncoder.encode(dados.senhaProvisoria()),
                    medico.getNome(),
                    PerfilUsuario.MEDICO,
                    null,
                    medico.getId(),
                    medico.getFotoUri(),
                    true,
                    true
            );
            usuarioRepository.save(usuarioMedico);
        }

        var uri = uriBuilder.path("/medicos/{id}").buildAndExpand(medico.getId()).toUri();
        return ResponseEntity.created(uri).body(new DadosDetalhamentoMedico(medico));
    }

    @GetMapping
    public ResponseEntity<Page<DadosListagemMedico>> listar(
            @PageableDefault(size = 10, sort = {"nome"}) Pageable paginacao) {
        var page = medicoRepository.findAllByAtivoTrue(paginacao)
                .map(DadosListagemMedico::new);
        return ResponseEntity.ok(page);
    }

    @PutMapping
    @Transactional
    public ResponseEntity<DadosDetalhamentoMedico> atualizar(@RequestBody @Valid DadosAtualizacaoMedico dados) {
        var medico = medicoRepository.getReferenceById(dados.id());
        medico.atualizarInformacoes(dados);
        if (usuarioRepository != null) {
            usuarioRepository.findByMedicoId(medico.getId()).ifPresent(u -> {
                if (dados.nome() != null && !dados.nome().isBlank()) {
                    u.atualizarNome(medico.getNome());
                }
                if (dados.fotoUri() != null) {
                    u.atualizarFoto(medico.getFotoUri());
                }
            });
        }
        return ResponseEntity.ok(new DadosDetalhamentoMedico(medico));
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<DadosDetalhamentoMedico> atualizarPorId(
            @PathVariable Long id,
            @RequestBody DadosAtualizacaoMedico dados) {
        if (dados.telefone() != null) {
            String digitos = dados.telefone().replaceAll("\\D", "");
            if (digitos.length() < 10 || digitos.length() > 11) {
                throw new ValidacaoException("Telefone inválido. Informe DDD + 8 ou 9 dígitos.");
            }
        }
        var medico = medicoRepository.getReferenceById(id);
        medico.atualizarInformacoes(new DadosAtualizacaoMedico(
                id,
                dados.nome(),
                dados.telefone(),
                dados.endereco(),
                dados.fotoUri(),
                dados.especialidade()
        ));
        if (usuarioRepository != null) {
            usuarioRepository.findByMedicoId(id).ifPresent(u -> {
                if (dados.nome() != null && !dados.nome().isBlank()) {
                    u.atualizarNome(medico.getNome());
                }
                if (dados.fotoUri() != null) {
                    u.atualizarFoto(medico.getFotoUri());
                }
            });
        }
        return ResponseEntity.ok(new DadosDetalhamentoMedico(medico));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        var medico = medicoRepository.getReferenceById(id);
        if (consultaRepository != null
                && consultaRepository.existsByMedicoIdAndMotivoCancelamentoIsNullAndConcluidaFalse(id)) {
            throw new ValidacaoException(
                    "Não é possível excluir um médico com consultas agendadas em aberto. Cancele ou conclua os atendimentos primeiro."
            );
        }
        medico.excluir();
        if (usuarioRepository != null) {
            usuarioRepository.findByMedicoId(id).ifPresent(Usuario::desativar);
        }
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}")
    public ResponseEntity<DadosDetalhamentoMedico> detalhar(@PathVariable Long id) {
        var medico = medicoRepository.getReferenceById(id);
        return ResponseEntity.ok(new DadosDetalhamentoMedico(medico));
    }

    @GetMapping("/{id}/horarios")
    public ResponseEntity<DadosHorariosMedico> listarHorariosDisponiveis(
            @PathVariable Long id,
            @RequestParam String data) {
        var ativo = medicoRepository.findAtivoById(id);
        if (!Boolean.TRUE.equals(ativo)) {
            throw new ValidacaoException("Médico não encontrado ou inativo.");
        }

        LocalDate dia = LocalDate.parse(data);
        if (dia.getDayOfWeek() == DayOfWeek.SUNDAY || dia.isBefore(LocalDate.now())) {
            return ResponseEntity.ok(new DadosHorariosMedico(id, data, List.of(), List.of()));
        }

        var consultasDoDia = consultaRepository != null
                ? consultaRepository.findAllByMedicoIdAndDataBetweenAndMotivoCancelamentoIsNull(
                        id, dia.atStartOfDay(), dia.atTime(23, 59, 59))
                : List.<com.clinichub.clinichub.model.entity.Consulta>of();

        LocalDateTime limiteAntecedencia = LocalDateTime.now().plusMinutes(30);
        List<String> disponiveis = new ArrayList<>();
        List<String> ocupados = new ArrayList<>();

        for (int hora = 7; hora <= 18; hora++) {
            LocalTime slotTime = LocalTime.of(hora, 0);
            LocalDateTime slotDataHora = LocalDateTime.of(dia, slotTime);
            String rotulo = slotTime.format(HORA_FMT);

            boolean conflita = consultasDoDia.stream().anyMatch(c ->
                    c.getData().isAfter(slotDataHora.minusHours(1))
                            && c.getData().isBefore(slotDataHora.plusHours(1)));

            if (conflita) {
                ocupados.add(rotulo);
            } else if (!slotDataHora.isBefore(limiteAntecedencia)) {
                disponiveis.add(rotulo);
            }
        }

        return ResponseEntity.ok(new DadosHorariosMedico(id, data, disponiveis, ocupados));
    }
}
