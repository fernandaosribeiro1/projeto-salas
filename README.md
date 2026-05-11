# 🏢 Sistema de Gestão de Salas

Uma plataforma corporativa moderna para gerenciamento inteligente de salas, reservas e organização de ambientes internos, desenvolvida com foco em escalabilidade, performance, experiência do usuário (UX) e boas práticas de engenharia de software.

O sistema permite centralizar o controle de espaços físicos corporativos, facilitando o agendamento de salas e otimizando a gestão de ambientes compartilhados.

---

# 🚀 Tecnologias e Stack Tecnológica

O projeto foi desenvolvido utilizando uma arquitetura moderna baseada em Frontend desacoplado com Backend as a Service (BaaS), garantindo alta produtividade, manutenção simplificada e escalabilidade.

---

## 💻 Frontend

### ⚛️ React + Vite
- Aplicação SPA (Single Page Application)
- Build otimizada e ambiente de desenvolvimento performático
- Hot Reload extremamente rápido

### 🟦 TypeScript
- Tipagem estática
- Maior segurança e previsibilidade do código
- Facilidade na manutenção e escalabilidade

### 🎨 Tailwind CSS
- Estilização moderna e responsiva
- Componentização visual
- Padronização de interface

### 🧩 shadcn/ui + Radix UI
- Componentes acessíveis
- Interface moderna e elegante
- Melhor experiência do usuário

### 🔄 TanStack Query (React Query)
- Gerenciamento de cache
- Sincronização de dados com servidor
- Controle eficiente de estados assíncronos

### 🎯 Lucide React
- Biblioteca moderna de ícones SVG
- Componentes leves e customizáveis

---

# ☁️ Backend & Infraestrutura

## 🐘 PostgreSQL + Supabase
- Banco de dados relacional robusto
- Persistência segura de dados
- Consultas performáticas

## 🔐 Supabase Auth
- Autenticação de usuários
- Controle de sessão
- Segurança de acesso

## 🌐 Vercel
- Deploy contínuo (CI/CD)
- Integração automatizada com GitHub
- Hospedagem otimizada para aplicações React

---

# 🏗️ Arquitetura do Projeto

A aplicação segue princípios modernos de organização de código, componentização e separação de responsabilidades.

```text
src/
├── components/     # Componentes reutilizáveis da interface
├── hooks/          # Hooks customizados e lógica reutilizável
├── integrations/   # Configuração do Supabase e integrações externas
├── pages/          # Páginas e rotas principais da aplicação
├── lib/            # Helpers, utilitários e instâncias globais
├── types/          # Interfaces e tipagens TypeScript
├── assets/         # Imagens, ícones e arquivos estáticos
└── styles/         # Estilos globais e customizações
```

---

# 🧠 Arquitetura Funcional

A estrutura foi projetada visando:

- Escalabilidade da aplicação
- Reutilização de componentes
- Facilidade de manutenção
- Padronização visual
- Melhor organização de responsabilidades
- Separação entre regras de negócio e interface

---

# 🔒 Segurança

O projeto utiliza mecanismos modernos de segurança através do ecossistema Supabase:

- Autenticação segura
- Controle de permissões
- Persistência protegida
- Gerenciamento de sessão
- Row Level Security (RLS)

O modelo de RLS garante que usuários acessem apenas informações autorizadas.

---

# 📱 Responsividade e UX

A interface foi desenvolvida priorizando:

- Responsividade completa
- Navegação intuitiva
- Design moderno
- Acessibilidade
- Experiência fluida em desktop e mobile

---

# ⚙️ Como Executar o Projeto Localmente

## 1️⃣ Clonar o Repositório

```bash
git clone https://github.com/fernandaosribeiro1/projeto-salas.git
```

```bash
cd projeto-salas
```

---

## 2️⃣ Instalar Dependências

```bash
npm install
```

---

## 3️⃣ Configurar Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
VITE_SUPABASE_URL=sua_url_do_supabase
VITE_SUPABASE_ANON_KEY=sua_chave_anonima_do_supabase
```

As credenciais podem ser obtidas no painel do Supabase em:

```text
Settings > API
```

---

## 4️⃣ Executar o Projeto

```bash
npm run dev
```

A aplicação ficará disponível em:

```text
http://localhost:5173
```

---

# 🌐 Deploy e Hospedagem

O projeto está preparado para deploy contínuo utilizando a plataforma Vercel.

Toda atualização enviada para a branch principal é automaticamente publicada em produção através do pipeline integrado com GitHub.

---

# 📊 Funcionalidades da Plataforma

## ✅ Funcionalidades Implementadas

- Cadastro e gerenciamento de salas
- Visualização de disponibilidade
- Interface responsiva
- Componentização de interface
- Navegação dinâmica
- Integração com Supabase
- Gerenciamento de estados assíncronos
- Estrutura escalável

---

## 🚧 Melhorias Futuras

- Controle avançado de permissões
- Dashboard administrativo
- Histórico de reservas
- Notificações em tempo real
- Integração com calendário corporativo
- Relatórios gerenciais
- Logs de auditoria
- Sistema de aprovação de reservas

---

# 🧪 Boas Práticas Aplicadas

- Clean Code
- Componentização
- Separação de responsabilidades
- Tipagem forte com TypeScript
- Estrutura modular
- Versionamento com Git
- Responsividade Mobile First
- Padronização visual
- Organização escalável

---

# 📌 Objetivo do Projeto

O objetivo deste sistema é fornecer uma solução moderna e eficiente para gerenciamento de salas corporativas, proporcionando melhor controle organizacional e otimização do uso de ambientes internos.

---

# 👩‍💻 Desenvolvedora

Desenvolvido por Fernanda Ribeiro.

### 🔗 GitHub
https://github.com/fernandaosribeiro1

---

# 📄 Licença

Este projeto está sob a licença MIT.

---

# 🚀 Considerações Finais

O Sistema de Gestão de Salas foi desenvolvido seguindo padrões modernos de desenvolvimento web, priorizando performance, escalabilidade, segurança e experiência do usuário.

A arquitetura modular e desacoplada permite fácil evolução da plataforma, possibilitando futuras integrações e expansão de funcionalidades conforme as necessidades do negócio.