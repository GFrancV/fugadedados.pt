const CLOSING = `

Aguardo resposta no prazo de um mês, previsto no artigo 12.º do mesmo regulamento.

Com os melhores cumprimentos,
[O seu nome]
[Email ou telefone que a entidade conhece]`;

/** Request for access, article 15 of the GDPR. With `leakDate`, it asks about that leak. */
export const accessLetter = (leakDate?: string) =>
  `Assunto: Pedido de acesso aos meus dados pessoais

Exmos. Senhores,

Ao abrigo do artigo 15.º do Regulamento Geral sobre a Proteção de Dados, peço que me informem:

1. Se tratam dados pessoais meus e, em caso afirmativo, quais, para que fins e com quem foram partilhados.
${
  leakDate
    ? `2. Se os meus dados foram expostos no incidente tornado público a ${leakDate} e, nesse caso, quais.
3. Que medidas tomaram e o que me recomendam fazer.`
    : "2. Se os meus dados foram expostos nalguma fuga e, nesse caso, quais e quando."
}

Peço também uma cópia dos meus dados.${CLOSING}`;

/** Request for erasure, article 17 of the GDPR. */
export const erasureLetter = `Assunto: Pedido de apagamento dos meus dados pessoais

Exmos. Senhores,

Ao abrigo do artigo 17.º do Regulamento Geral sobre a Proteção de Dados, peço que apaguem os dados pessoais que guardam sobre mim e de que já não precisam.

Se a lei vos obrigar a conservar alguns, peço que me digam quais, porquê e até quando.${CLOSING}`;
