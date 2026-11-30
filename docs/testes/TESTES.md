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

## O que AINDA NÃO foi validado

Os critérios do HTS-002 pedem validação com ROMs reais. Isto ainda não foi feito:

- Reconhecimento do mapeamento em ROMs reais de SNES.
- Checksum comparado com um programa de referência independente.
- Regra de espelhamento do checksum para tamanhos que não são potência de dois. Foi implementada, mas nunca conferida com uma ROM real.
- Título de jogos japoneses reais.
- Mapeamento ExLoROM (não há caso de teste).

Até essa validação, o módulo não deve ser considerado concluído.

---

Versão

v0.2.0
