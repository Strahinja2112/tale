export function BookLoader() {
	return (
		<div className="flex flex-col items-center gap-4" role="status">
			<div className="book-loader" aria-hidden="true">
				<div className="book-loader__page book-loader__page--left" />
				<div className="book-loader__page book-loader__page--right" />
				<div className="book-loader__cover">
					<span />
					<span />
				</div>
			</div>
			<p className="text-sm text-muted-foreground">Opening book…</p>
		</div>
	);
}
