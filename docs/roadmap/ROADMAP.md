# ROADMAP

Planejamento das versões do Projeto Hermes.

**Regras deste documento**

- Cada versão só começa depois de cumprir o fluxo oficial: ideia, RFC, discussão, aprovação, HTS, implementação, validação e atualização da documentação.
- Uma etapa só é considerada concluída quando for validada com uma ROM real. Etapas simuladas não contam.
- A ordem pode mudar se a validação mostrar que é necessário. Mudanças de rumo devem ser registradas em `docs/decisoes/`.
- Não há datas previstas. O ritmo depende dos testes.

---

## v0.1.0 — Fundação (concluída)

- Estrutura do repositório e da documentação.
- Arquitetura geral (HTS-001) e especificação geral (HTS-000).
- RFC-0001: idioma da documentação.
- RFC-0002: execução no navegador e modelo de IA local.
- Licença proprietária.

---

## v0.2.0 — Protótipo honesto

Objetivo: levar para este repositório o que já funciona do protótipo do Lovable e remover o que é simulado.

- Migrar para `src/` a leitura de ZIP, a identificação de cabeçalho e de mapeamento, e a interface.
- Etapas não implementadas devem aparecer como "não implementado", e nunca como concluídas.
- Calcular de verdade o checksum a partir do conteúdo da ROM, em vez de só conferir o cabeçalho.
- Corrigir a leitura do título para jogos japoneses.
- O histórico da biblioteca não pode registrar "tradução gerada" se nenhuma tradução foi feita.
- Remover o código do servidor do Lovable (`translate.functions.ts`), que não faz parte da RFC-0002.

Documentos necessários: HTS do módulo de análise de ROM.

---

## v0.3.0 — Extração de texto (primeiro teste real)

Objetivo: ler os textos de um jogo de SNES de verdade e exportá-los.

- Escolher o jogo de teste (ainda a definir). Preferência por um jogo com bastante texto e documentação pública sobre a sua tabela de caracteres.
- Suporte a tabelas de caracteres (arquivos `.tbl`).
- Localizar blocos de texto e os ponteiros que apontam para eles.
- Exportar os textos para um arquivo editável.
- Medir quantos textos foram encontrados corretamente, comparando com a conferência manual.

Documentos necessários: RFC sobre tabelas de caracteres e ponteiros; HTS de extração.

---

## v0.4.0 — Motor de tradução local

Objetivo: traduzir os textos extraídos com o modelo local previsto na RFC-0002.

- Interface do motor de tradução, para permitir a troca de modelo no futuro.
- Integração do modelo local (candidato inicial: NLLB-200 com Transformers.js).
- Preservação de códigos de controle e marcadores dentro dos textos.
- Teste de qualidade com texto de jogo (frases curtas).
- Decisão registrada sobre o motor opcional por API.

Documentos necessários: HTS do motor de tradução.

---

## v0.5.0 — Reconstrução da ROM

Objetivo: gerar uma ROM traduzida e funcional, sem alterar a original.

- Reinserção dos textos traduzidos.
- Adaptação ao espaço disponível.
- Atualização de ponteiros.
- Fonte com acentos para português.
- Recalcular o checksum.
- Geração de patch (IPS e BPS).

Documentos necessários: HTS de ponteiros e reconstrução.

---

## v0.6.0 — Validação automática

Objetivo: verificar o resultado sem depender de conferência manual.

- Validação em emulador.
- Casos de teste registrados em `docs/testes/`.
- Relatório técnico do que foi feito em cada ROM.

---

## Depois (sem ordem definida)

Itens que dependem de RFC própria e de a base em SNES estar funcionando:

- Ampliar a análise para outros jogos de SNES, com compressão e fontes em gráficos.
- Banco de Conhecimento e Game DNA, para reaproveitar o que foi aprendido em cada jogo.
- Outros consoles, que pedem um novo módulo de análise, já previsto na seção Escalabilidade do HTS-001.
- Contas, biblioteca na nuvem e sincronização (ver `docs/pesquisa/IDEIAS.md`).

---

Versão

v0.1.0
