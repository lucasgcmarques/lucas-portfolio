type Props = {
  text: string;
  as?: "h1" | "h2" | "h3" | "p" | "span";
  className?: string;
  id?: string;
};

/**
 * Título no jogo de pesos da marca (como OLHO NEGRO STORE): a primeira
 * palavra em Black condensada, o resto em Thin, tudo em itálico e caixa alta.
 * Uma palavra só fica toda em Black; uma palavra curta no começo (À, O)
 * vai junto com a seguinte. O texto continua inteiro e com espaços,
 * então o leitor de tela lê o título normalmente.
 */
export function MixedTitle({ text, as: Tag = "h2", className, id }: Props) {
  const words = text.trim().split(/\s+/);
  // Palavra curta no começo ("À propos", "O Musical") vai junto com a seguinte.
  const take = words.length >= 2 && words[0].length <= 2 ? 2 : 1;
  const first = words.slice(0, take).join(" ");
  const rest = words.slice(take).join(" ");

  return (
    <Tag id={id} className={`mixed ${className ?? ""}`}>
      {first}
      {rest ? (
        <>
          {" "}
          <span className="mixed-rest">{rest}</span>
        </>
      ) : null}
    </Tag>
  );
}
