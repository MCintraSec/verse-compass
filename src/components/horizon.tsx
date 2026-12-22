export function Horizon() {
  return (
    <svg className="horizon" viewBox="0 0 1440 300" preserveAspectRatio="none" aria-hidden="true">
      <path
        className="hills-far"
        d="M0 84C160 60 260 8 420 24S700 96 880 60 1200 0 1440 44V300H0Z"
      />
      <path
        className="hills-middle"
        d="M0 162C140 142 300 118 470 136S760 182 960 150 1260 104 1440 134V300H0Z"
      />
      <path
        className="hills-near"
        d="M0 248C200 226 380 230 580 248S980 268 1140 244 1340 224 1440 234V300H0Z"
      />
    </svg>
  );
}
