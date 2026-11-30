# CHANGELOG

Registro das mudanças do Projeto Hermes.

---

## v0.2.0 (em andamento)

- HTS-002: Módulo de Análise de ROM (aprovado).
- ROADMAP preenchido com as versões previstas.
- Módulo de análise de ROM implementado em `src/modules/rom-analysis/`, com 22 testes automatizados em ROMs sintéticas.
- Base do projeto criada com Vite, React e TypeScript.
- Página de teste do módulo de análise: recebe uma ROM no navegador e mostra o relatório, com as etapas ainda não implementadas marcadas como tal.
- Primeira validação do módulo com uma ROM real (Brain Lord, USA): mapeamento, título, região e checksum conferidos, inclusive a regra de espelhamento para 1,5 MB. A validação com mais ROMs continua pendente.

---

## v0.1.0

- Estrutura inicial do projeto.
- Documentação oficial em português (RFC-0001).
- HTS-000: Especificação Geral do Projeto Hermes (rascunho).
- HTS-001: Arquitetura Geral (em desenvolvimento).
- Guia do Desenvolvedor.
- MAPA da documentação.
- Ideias futuras registradas em `docs/pesquisa/IDEIAS.md`.
- Criação das pastas `src/`, `testes/`, `exemplos/` e `assets/`.
- Licença proprietária (todos os direitos reservados) definida no arquivo `LICENSE`.
- README atualizado: seções de contribuição, licença e estrutura do projeto.
- RFC-0002: Ambiente de Execução e Tecnologias Iniciais (aprovada). Define execução no navegador, modelo de IA local e a regra de que nenhuma etapa do pipeline pode ser exibida como concluída sem ter sido executada.
- Correção de organização: `CHANGELOG.md` movido para a raiz; arquivo `GUIA_DO_DESENVOLVEDOR.md` com nome corrigido.
