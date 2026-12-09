# E-GAM Workflow

Sistema de gestão de projetos sociais do Instituto Genésio Antônio Mendes (IGAM).

## Sobre o projeto

O E-GAM Workflow é uma aplicação web para gerenciamento de projetos sociais. A plataforma permite que ONGs se cadastrem, submetam seus projetos e acompanhem o processo de análise. A equipe do IGAM (administradores) gerencia as ONGs, analisa os projetos, altera status e emite relatórios.

## Perfis de acesso

- **Administrador (IGAM):** acesso total ao sistema, incluindo gestão de ONGs, análise de projetos e relatórios.
- **ONG:** acesso restrito à área da organização, onde pode cadastrar e gerenciar seus próprios projetos.

## Fluxo de cadastro

1. A ONG se cadastra pela página pública `/ong/cadastrar`.
2. O cadastro entra com status **PENDENTE** e aguarda aprovação do IGAM.
3. Um administrador acessa a tela de gestão de ONGs e aprova o cadastro.
4. A ONG só consegue acessar o portal `/ong/projetos` após a aprovação.

## Tecnologias

- **Front-end:** Next.js (App Router), React, TypeScript, CSS Modules.
- **Back-end:** Node.js, Express, TypeScript, Supabase (Auth, Database e Storage).
- **Hospedagem:** Vercel.

## Estrutura do projeto

O projeto é um monorepo com duas pastas principais:

- `backend/`: API REST em Express.
- `frontend/`: aplicação Next.js.

## Instalação e execução

### Pré-requisitos

- Node.js
- npm ou yarn
- Conta no Supabase (para as credenciais)

### Back-end

1. Acesse a pasta: `cd backend`
2. Instale as dependências: `npm install`
3. Crie um arquivo `.env` em `backend/` com as variáveis:

```env
PORT=3000
SUPABASE_URL=url_do_supabase
SUPABASE_KEY=chave_do_supabase
FRONTEND_ORIGIN=http://localhost:3001
```

4. Rode o projeto: `npm run dev`

A API estará disponível em `http://localhost:3000`.

### Front-end

1. Acesse a pasta: `cd frontend`
2. Instale as dependências: `npm install`
3. Crie um arquivo `.env.local` em `frontend/` com:

```env
NEXT_PUBLIC_API_URL=http://localhost:3000
```

4. Rode o projeto: `npm run dev`

O front-end estará disponível em `http://localhost:3001`.

## Funcionalidades

### Administrador

- Login único em `/login`
- Home (`/home`) com métricas gerais
- Explorar projetos (`/projetos`) com filtros por status, área e lei de incentivo, e alteração de status em cada projeto
- Detalhe do projeto com histórico, documentos e alteração de status
- Gestão de ONGs (`/ongs`): aprovar, editar, redefinir senha e excluir
- Gestão de usuários (`/usuarios`)
- Emissão de relatórios em PDF

### ONG

- Cadastro público em `/ong/cadastrar` (sujeito a aprovação)
- Login único em `/login`
- Área da ONG em `/ong/projetos`, com listagem dos projetos próprios
- Upload e gerenciamento de documentos em PDF

## Equipe

- **Liander:** Desenvolvedor Front-end
- **Anthony:** Desenvolvedor Back-end
- **Yuri:** Líder, Desenvolvedor Back-end e Banco de Dados 
- **Kenzo:** Desenvolvedor Front-end e UI/UX Designer
