alter table consultas
    add column concluida tinyint not null default 0,
    add column concluida_em datetime null;
