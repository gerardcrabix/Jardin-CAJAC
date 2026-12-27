// Pictogrammes du temps. Le texte équivalent est donné par la ligne du jour.
const Soleil = ({ x = 16, y = 16, r = 6 }) => (
  <g className="t-soleil" transform={`translate(${x} ${y})`}>
    <circle r={r} />
    {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} transform={`rotate(${a})`} d={`M0 ${-r - 2.5}v-3`} />)}
  </g>
);
const Nuage = ({ y = 0, sombre }) => <path className={sombre ? 't-nuage sombre' : 't-nuage'} transform={`translate(0 ${y})`} d="M9.500 24a5.500 5.500 0 0 1-.6-10.960 7.500 7.500 0 0 1 14.400-1.200A6.100 6.100 0 0 1 22.500 24z" />;
const DESSINS = {
  soleil: <Soleil />,
  eclaircies: <><Soleil x={21} y={11} r={4.5} /><Nuage y={3} /></>,
  nuage: <Nuage y={-1} />,
  brouillard: <><Nuage y={-5} /><path className="t-trait" d="M7 23h18M10 27.500h12" /></>,
  pluie: <><Nuage y={-5} sombre /><path className="t-goutte" d="M11 23l-1.500 5M16.500 23l-1.500 5M22 23l-1.500 5" /></>,
  neige: <><Nuage y={-5} /><path className="t-flocon" d="M10.500 24.500h.01M16 27.500h.01M21.500 24.500h.01" /></>,
  gel: <path className="t-gel" d="M16 4v24M5.600 10l20.800 12M26.400 10L5.600 22M13 6l3 3 3-3M13 26l3-3 3 3M6 14l4-1.500L9 8.500M26 18l-4 1.500 1 4M6 18l4 1.500-1 4M26 14l-4-1.500 1-4" />,
  vent: <path className="t-trait" d="M4 12h14a4 4 0 1 0-4-4M4 17h20a4 4 0 1 1-4 4M4 22h9a3 3 0 1 1-3 3" />,
  orage: <><Nuage y={-5} sombre /><path className="t-eclair" d="M17 18l-5 7h3.500L14 31l6-8h-3.500z" /></>,
};
export default function Temps({ nom }) {
  return <svg className="temps" viewBox="0 0 32 32" data-temps={nom ?? 'inconnu'} aria-hidden="true">{DESSINS[nom]}</svg>;
}
