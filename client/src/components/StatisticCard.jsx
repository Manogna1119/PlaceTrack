function StatisticCard({ label, value, detail }) {
  return (
    <article className="statistic-card">
      <span className="statistic-card__accent" aria-hidden="true" />
      <p className="statistic-card__label">{label}</p>
      <p className="statistic-card__value">
        {new Intl.NumberFormat("en-IN").format(value)}
      </p>
      {detail ? <p className="statistic-card__detail">{detail}</p> : null}
    </article>
  );
}

export default StatisticCard;
