package com.clinichub.clinichub.controller;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.clinichub.clinichub.enums.PerfilUsuario;
import com.clinichub.clinichub.infra.exception.ValidacaoException;
import com.clinichub.clinichub.infra.security.DadosTokenJWT;
import com.clinichub.clinichub.infra.security.DadosUsuarioAutenticado;
import com.clinichub.clinichub.infra.security.TokenService;
import com.clinichub.clinichub.model.dto.DadosAlteracaoSenha;
import com.clinichub.clinichub.model.dto.DadosAutenticacao;
import com.clinichub.clinichub.model.dto.DadosCadastroContaPaciente;
import com.clinichub.clinichub.model.dto.DadosCadastroPaciente;
import com.clinichub.clinichub.model.dto.DadosPerfilDetalhado;
import com.clinichub.clinichub.model.entity.Medico;
import com.clinichub.clinichub.model.entity.Paciente;
import com.clinichub.clinichub.model.entity.Usuario;
import com.clinichub.clinichub.repository.MedicoRepository;
import com.clinichub.clinichub.repository.PacienteRepository;
import com.clinichub.clinichub.repository.UsuarioRepository;

import jakarta.validation.Valid;

@RestController
public class AutenticacaoController {

    private final AuthenticationManager manager;
    private final TokenService tokenService;
    private final UsuarioRepository usuarioRepository;
    private final PacienteRepository pacienteRepository;
    private final MedicoRepository medicoRepository;
    private final PasswordEncoder passwordEncoder;

    public AutenticacaoController(
            AuthenticationManager manager,
            TokenService tokenService,
            UsuarioRepository usuarioRepository) {
        this(manager, tokenService, usuarioRepository, null, null, null);
    }

    @Autowired
    public AutenticacaoController(
            AuthenticationManager manager,
            TokenService tokenService,
            UsuarioRepository usuarioRepository,
            PacienteRepository pacienteRepository,
            MedicoRepository medicoRepository,
            PasswordEncoder passwordEncoder) {
        this.manager = manager;
        this.tokenService = tokenService;
        this.usuarioRepository = usuarioRepository;
        this.pacienteRepository = pacienteRepository;
        this.medicoRepository = medicoRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping("/login")
    public ResponseEntity<DadosTokenJWT> efetuarLogin(@RequestBody @Valid DadosAutenticacao dados) {
        var authenticationToken = new UsernamePasswordAuthenticationToken(dados.login(), dados.senha());
        var authentication = manager.authenticate(authenticationToken);
        var usuario = (Usuario) authentication.getPrincipal();
        var tokenJWT = tokenService.gerarToken(usuario);
        return ResponseEntity.ok(new DadosTokenJWT(tokenJWT, new DadosUsuarioAutenticado(usuario)));
    }

    @PostMapping("/cadastro")
    @Transactional
    public ResponseEntity<DadosTokenJWT> cadastrarPaciente(@RequestBody @Valid DadosCadastroContaPaciente dados) {
        String email = dados.email().trim().toLowerCase();
        String cpf = dados.cpf().trim();

        if (usuarioRepository.existsByLogin(email)
                || (pacienteRepository != null && pacienteRepository.existsByEmail(email))) {
            throw new ValidacaoException("Já existe uma conta cadastrada com este e-mail.");
        }
        if (pacienteRepository != null && pacienteRepository.existsByCpf(cpf)) {
            throw new ValidacaoException("Já existe um paciente cadastrado com este CPF.");
        }

        var paciente = new Paciente(new DadosCadastroPaciente(
                dados.nome().trim(),
                email,
                dados.telefone().trim(),
                cpf,
                dados.endereco()
        ));
        pacienteRepository.save(paciente);

        var usuario = new Usuario(
                null,
                email,
                passwordEncoder.encode(dados.senha()),
                paciente.getNome(),
                PerfilUsuario.PACIENTE,
                paciente.getId(),
                null,
                null,
                false,
                true
        );
        usuarioRepository.save(usuario);

        var tokenJWT = tokenService.gerarToken(usuario);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new DadosTokenJWT(tokenJWT, new DadosUsuarioAutenticado(usuario)));
    }

    @GetMapping("/perfil")
    public ResponseEntity<DadosUsuarioAutenticado> perfil(@AuthenticationPrincipal Usuario usuario) {
        var salvo = usuarioRepository.findById(usuario.getId()).orElse(usuario);
        return ResponseEntity.ok(new DadosUsuarioAutenticado(salvo));
    }

    @GetMapping("/perfil/dados")
    public ResponseEntity<DadosPerfilDetalhado> dadosPessoais(@AuthenticationPrincipal Usuario usuario) {
        var salvo = usuarioRepository.findById(usuario.getId()).orElse(usuario);
        Paciente paciente = (salvo.getPacienteId() != null && pacienteRepository != null)
                ? pacienteRepository.findById(salvo.getPacienteId()).orElse(null)
                : null;
        Medico medico = (salvo.getMedicoId() != null && medicoRepository != null)
                ? medicoRepository.findById(salvo.getMedicoId()).orElse(null)
                : null;
        return ResponseEntity.ok(DadosPerfilDetalhado.deUsuario(salvo, paciente, medico));
    }

    @PutMapping("/perfil/foto")
    @Transactional
    public ResponseEntity<DadosUsuarioAutenticado> atualizarFoto(
            @AuthenticationPrincipal Usuario usuario,
            @RequestBody Map<String, String> corpo) {
        var salvo = usuarioRepository.getReferenceById(usuario.getId());
        String fotoUri = corpo.get("fotoUri");
        salvo.atualizarFoto(fotoUri);
        if (salvo.getMedicoId() != null && medicoRepository != null) {
            medicoRepository.findById(salvo.getMedicoId())
                    .ifPresent(medico -> medico.atualizarFoto(fotoUri));
        }
        return ResponseEntity.ok(new DadosUsuarioAutenticado(salvo));
    }

    @PutMapping("/perfil/senha")
    @Transactional
    public ResponseEntity<DadosUsuarioAutenticado> alterarSenha(
            @AuthenticationPrincipal Usuario usuario,
            @RequestBody @Valid DadosAlteracaoSenha dados) {
        var salvo = usuarioRepository.findById(usuario.getId())
                .orElseThrow(() -> new ValidacaoException("Usuário não encontrado."));

        if (dados.senhaAtual() != null && !dados.senhaAtual().isBlank()
                && passwordEncoder != null
                && !passwordEncoder.matches(dados.senhaAtual(), salvo.getSenha())) {
            throw new ValidacaoException("Senha atual incorreta.");
        }
        if (passwordEncoder != null && passwordEncoder.matches(dados.novaSenha(), salvo.getSenha())) {
            throw new ValidacaoException("A nova senha deve ser diferente da senha atual.");
        }

        String novaHash = passwordEncoder != null
                ? passwordEncoder.encode(dados.novaSenha())
                : dados.novaSenha();
        salvo.alterarSenha(novaHash);
        return ResponseEntity.ok(new DadosUsuarioAutenticado(salvo));
    }
}
