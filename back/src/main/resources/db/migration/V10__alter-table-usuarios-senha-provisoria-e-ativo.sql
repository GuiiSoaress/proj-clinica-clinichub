alter table usuarios
    add column precisa_trocar_senha tinyint not null default 0,
    add column ativo tinyint not null default 1;
