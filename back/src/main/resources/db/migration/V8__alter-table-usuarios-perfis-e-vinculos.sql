alter table usuarios
    add column nome varchar(100) not null default 'Usuário',
    add column perfil varchar(20) not null default 'RECEPCAO',
    add column paciente_id bigint null,
    add column medico_id bigint null,
    add column foto_uri varchar(500) null,
    add constraint fk_usuarios_paciente_id foreign key (paciente_id) references pacientes(id),
    add constraint fk_usuarios_medico_id foreign key (medico_id) references medicos(id);

alter table medicos
    add column foto_uri varchar(500) null;

update usuarios
set nome = 'Recepção',
    perfil = 'RECEPCAO'
where login = 'admin@clinichub.com';

insert into medicos (nome, email, telefone, crm, especialidade, logradouro, bairro, cep, numero, uf, cidade, ativo)
values ('Dra Camila Rocha', 'camila@clinichub.com', '11999990001', '513115', 'CARDIOLOGIA', 'Av. Paulista', 'Bela Vista', '01310100', '1200', 'SP', 'São Paulo', 1);

insert into pacientes (nome, email, cpf, telefone, logradouro, bairro, cep, numero, uf, cidade, ativo)
values ('Guilherme Soares', 'paciente@clinichub.com', '111.111.111-11', '11999990002', 'Av. Paulista', 'Bela Vista', '01310100', '1200', 'SP', 'São Paulo', 1);

insert into usuarios (login, senha, nome, perfil, medico_id)
values (
    'camila@clinichub.com',
    '$2a$10$7qoiGo8MY204lRyCiRhg2uwaHGK10JU6XDP.UdYGAuxw.dZde8C.6',
    'Dra Camila Rocha',
    'MEDICO',
    (select id from medicos where email = 'camila@clinichub.com' limit 1)
);

insert into usuarios (login, senha, nome, perfil, paciente_id)
values (
    'paciente@clinichub.com',
    '$2a$10$7qoiGo8MY204lRyCiRhg2uwaHGK10JU6XDP.UdYGAuxw.dZde8C.6',
    'Guilherme Soares',
    'PACIENTE',
    (select id from pacientes where email = 'paciente@clinichub.com' limit 1)
);
