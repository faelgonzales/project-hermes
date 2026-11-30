# TESTES

Casos de teste, critérios de validação e resultados do Projeto Hermes.

---

# HTS-002 — Módulo de Análise de ROM

## Como rodar

No terminal, na raiz do projeto:

```
npm test
```

Os testes ficam em `testes/rom-analysis/`.

## Resultado mais recente

22 testes, todos passando, em ROMs **sintéticas**.

As ROMs sintéticas são geradas por código (`testes/rom-analysis/helpers.ts`), com conteúdo pseudoaleatório fixo e um cabeçalho montado à mão. Não são jogos reais e não há nenhuma ROM no repositório.

## Casos cobertos (ROMs sintéticas)

| Caso | Resultado esperado |
|---|---|
| LoROM de 256 KB | Mapeamento, título, região e checksum válido; confiança alta |
| HiROM de 512 KB | Mapeamento HiROM; checksum válido |
| ExHiROM de 8 MB | Mapeamento ExHiROM; checksum válido |
| Cabeçalho de cópia de 512 bytes | Detectado e ignorado; mesmo resultado |
| Checksum gravado errado | Situação "inconsistente" |
| Complemento que não combina | Situação "inconsistente" |
| HiROM com checksum quebrado | Ainda reconhecida pelo byte de modo de mapeamento, sem confiança alta |
| Cálculo conferido à mão | Checksum calculado igual a 1352 (aritmética feita fora do código) |
| Título com katakana de um byte | Decodificado corretamente |
| Título com bytes desconhecidos | Aparecem como ?, com aviso |
| Dados aleatórios | Mapeamento "desconhecido", confiança baixa, sem chute |
| Tamanho de 384 KB (espelhamento) | Checksum válido, com aviso de regra não validada |
| Divergência em tamanho espelhado | "Não verificado", nunca "inconsistente" |
| Tamanho de 448 KB (sem regra) | "Não verificado", nunca "válido" |
| ZIP e arquivo cru | Resultado idêntico |
| ZIP com mais de um candidato | Informa quais existiam |
| ROM original | Nunca alterada |
| Erros | Arquivo vazio, ZIP vazio, ZIP corrompido, ROM pequena demais, arquivo grande demais |

Para confirmar que os testes pegam erros, o código foi quebrado de propósito em três pontos (constante do checksum, byte de modo de mapeamento e limite de tamanho). Em cada caso ao menos um teste falhou, e um deles só passou a falhar depois de acrescentado o caso "HiROM com checksum quebrado".

## Validação com ROMs reais

Resultados informados pelo autor, a partir da página de teste, com ROMs fornecidas por ele. Nenhuma ROM é guardada no repositório.

### 1. Brain Lord (USA) — 30/11/2026

| Campo | Resultado |
|---|---|
| Entrada | ZIP com um arquivo `.sfc` |
| Tamanho | 1.572.864 bytes (1,5 MB), sem cabeçalho de cópia |
| Mapeamento | HiROM, cabeçalho em 0xFFC0, confiança alta (pontuação 21) |
| Modo de mapeamento | 0x31 (HiROM com FastROM) |
| Título | BRAIN LORD |
| Região | América do Norte |
| Código da empresa | B4 |
| Tamanho declarado | 2.048 KB |
| Checksum gravado | 0xA16A |
| Checksum calculado | 0xA16A |
| Situação | Válido |

O que isso confirmou:

- Leitura de ZIP, mapeamento HiROM, título e região em uma ROM real.
- A regra de espelhamento do checksum para o tamanho de 1 MB + 512 KB: o valor calculado pelo módulo igualou o que o fabricante gravou no cartucho (a chance de coincidência é de 1 em 65.536).
- O complemento gravado combina com o checksum (0xA16A e 0x5E95 somam 0xFFFF).

### 2. Super Bomberman 3 (Japan) — 30/11/2026

| Campo | Resultado |
|---|---|
| Entrada | ZIP com um arquivo `.sfc` |
| Tamanho | 1.572.864 bytes (1,5 MB), sem cabeçalho de cópia |
| Mapeamento | HiROM, cabeçalho em 0xFFC0, confiança alta (pontuação 21) |
| Modo de mapeamento | 0x31 (HiROM com FastROM) |
| Título | Hu SUPER BOMBERMAN 3 |
| Região | Japão |
| Código da empresa | 18 |
| Tamanho declarado | 2.048 KB |
| Checksum gravado | 0x89FE |
| Checksum calculado | 0x89FE |
| Situação | Válido |

Observações:

- Tem o mesmo tamanho do Brain Lord (1 MB + 512 KB). É uma segunda confirmação da regra de espelhamento para esse mesmo formato de tamanho, e não um tamanho novo.
- O autor havia mencionado que esta ROM seria LoROM. O módulo identificou HiROM, com checksum e complemento coerentes em 0xFFC0 e modo de mapeamento 0x31. A evidência favorece HiROM. A divergência com a informação do autor ficou em aberto.

### 3. UMK3_PT_BR (.smc) — 30/11/2026

| Campo | Resultado |
|---|---|
| Entrada | Arquivo `.smc` direto, sem ZIP, com cabeçalho de cópia |
| Tamanho | 4.194.304 bytes (4 MB), sem o cabeçalho de cópia de 512 bytes |
| Mapeamento | HiROM, cabeçalho em 0xFFC0, confiança alta (pontuação 21) |
| Modo de mapeamento | 0x31 (HiROM com FastROM) |
| Título | ULTIMATE KOMBAT 3 |
| Região | América do Norte |
| Código da empresa | 5D |
| Tamanho declarado | 4.096 KB |
| Checksum gravado | 0x64E9 (o complemento gravado, 0x9B16, combina com ele) |
| Checksum calculado | 0xD5B6 |
| Situação | Inconsistente |

Observações:

- Confirmou, em uma ROM real, a detecção do cabeçalho de cópia de 512 bytes, a leitura de um `.smc` sem ZIP e o tamanho de 4 MB.
- O nome do arquivo indica uma tradução de fã (PT_BR), ou seja, uma ROM modificada. Patches de tradução normalmente não atualizam o checksum, e o resultado é coerente com isso: o par checksum e complemento gravado é válido entre si, mas não corresponde ao conteúdo atual.
- Esta ROM **não** permite concluir que a soma direta (tamanho em potência de dois) está correta. Sem uma ROM de 4 MB original, não dá para separar "ROM modificada" de "erro do módulo".

### Resumo das validações reais

Até agora: 3 ROMs, todas HiROM. **Nenhuma LoROM real foi testada.**

## O que AINDA NÃO foi validado

Os critérios do HTS-002 pedem validação com um conjunto de ROMs reais. Já existem três, todas HiROM. Falta:

- **Uma ROM LoROM real** (a maioria dos jogos de SNES).
- A soma direta do checksum (tamanho em potência de dois: 1 MB, 2 MB, 4 MB) em uma ROM **original, sem modificação**.
- Outros tamanhos que usam espelhamento (por exemplo 3 MB ou 1,25 MB). O 1,5 MB já foi conferido duas vezes.
- Mapeamentos ExHiROM e ExLoROM.
- Título de jogos japoneses reais com caracteres japoneses (o Super Bomberman 3 japonês tem título em ASCII).
- Tamanhos sem regra implementada (por exemplo 1,75 MB), que continuam como "não verificado".

Até essa validação, o módulo não deve ser considerado concluído. Uma única ROM não basta para isso.

---

Versão

v0.2.0
