# GUIA DO DESENVOLVEDOR

Este documento define as regras oficiais para qualquer pessoa ou Inteligência Artificial que participe do desenvolvimento do Projeto Hermes.

---

# Objetivo

Garantir que todas as implementações mantenham a arquitetura, organização e filosofia do Projeto Hermes.

Nenhuma implementação deve comprometer a qualidade, modularidade ou evolução futura do sistema.

---

# Fluxo Oficial de Desenvolvimento

Toda nova funcionalidade deverá seguir obrigatoriamente o fluxo abaixo:

Ideia

↓

RFC

↓

Discussão

↓

Aprovação

↓

HTS

↓

Implementação

↓

Validação

↓

Atualização da documentação

↓

Nova versão

---

# Ordem de Prioridade

Ao desenvolver qualquer funcionalidade, seguir a seguinte ordem de prioridade:

1. HTS
2. RFC
3. Arquitetura
4. Roadmap
5. Código existente

Caso exista conflito entre documentos, interromper imediatamente a implementação e informar o conflito encontrado.

---

# Regras Gerais

É proibido:

- Alterar a arquitetura sem aprovação.
- Implementar funcionalidades não documentadas.
- Ignorar especificações técnicas.
- Modificar componentes sem necessidade.

É obrigatório:

- Respeitar todos os documentos HTS.
- Respeitar todas as RFC aprovadas.
- Manter baixo acoplamento.
- Manter alta coesão.
- Criar código reutilizável.
- Escrever código legível.
- Preservar compatibilidade com versões anteriores sempre que possível.

---

# Comunicação entre Componentes

Os módulos do Hermes devem comunicar-se apenas através das interfaces previstas pela arquitetura.

Nenhum componente poderá acessar diretamente a implementação interna de outro módulo.

---

# Documentação

Toda alteração significativa deverá atualizar, quando necessário:

- HTS
- RFC
- Roadmap
- CHANGELOG

Nunca deixar documentação desatualizada.

---

# Implementações

Antes de iniciar qualquer implementação:

1. Ler os documentos informados.
2. Identificar possíveis conflitos.
3. Validar dependências.
4. Confirmar aderência à arquitetura.

Após a implementação:

1. Informar os arquivos alterados.
2. Informar possíveis impactos.
3. Informar documentos que precisam ser atualizados.
4. Informar testes recomendados.

---

# Filosofia

O Projeto Hermes prioriza qualidade, organização e evolução contínua.

Implementações rápidas nunca devem comprometer a arquitetura do sistema.

Cada alteração deve tornar o Projeto Hermes melhor do que antes.

---

Versão

v0.1.0
