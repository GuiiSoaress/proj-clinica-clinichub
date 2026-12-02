create table sinais_vitais(
    id bigint not null auto_increment,
    consulta_id bigint not null,
    frequencia_media int not null,
    quantidade_leituras int not null default 1,
    origem varchar(20) not null,
    registrado_por bigint not null,
    registrado_em datetime not null,

    primary key(id),
    constraint fk_sinais_consulta_id foreign key(consulta_id) references consultas(id),
    constraint fk_sinais_usuario_id foreign key(registrado_por) references usuarios(id)
);

create table dispositivos_push(
    id bigint not null auto_increment,
    token varchar(255) not null unique,
    usuario_id bigint not null,
    plataforma varchar(30) not null,
    modelo varchar(100),
    registrado_em datetime not null,

    primary key(id),
    constraint fk_dispositivos_usuario_id foreign key(usuario_id) references usuarios(id)
);
