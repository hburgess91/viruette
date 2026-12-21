// On a computer the inner pages never scroll down: their content flows into columns across a fixed spread, and the
// spread turns sideways a page at a time (keys, wheel, trackpad, arrow keys). Phones scroll as usual.
class Deck {
	on = $state(false);
	page = $state(0);
	pages = $state(1);
	sheet: HTMLElement | null = null;
	gap = 0;
	stride() { return this.sheet ? this.sheet.clientWidth + this.gap : 1; }
	measure() {
		if (!this.sheet || !this.on) { this.pages = 1; this.page = 0; return; }
		this.gap = parseFloat(getComputedStyle(this.sheet).columnGap) || 0;
		// the page the last thing on it sits on (scrollWidth undercounts overflow columns)
		const last = this.sheet.lastElementChild;
		this.pages = Math.max(1, Math.round((this.sheet.scrollWidth + this.gap) / this.stride()), last ? this.pageOf(last) + 1 : 1);
		if (this.page > this.pages - 1) this.page = this.pages - 1;
	}
	go(n: number) { this.page = Math.min(Math.max(0, n), this.pages - 1); }
	turn(by: number) { this.go(this.page + by); }
	/** the page an element sits on */
	pageOf(el: Element) {
		if (!this.sheet) return 0;
		const x = el.getBoundingClientRect().left - this.sheet.getBoundingClientRect().left;
		return Math.floor((x + 2) / this.stride());
	}
	/** bring an element into view: turn to its page here, scroll to it on a phone */
	reveal(el: Element | null) {
		if (!el) return;
		if (this.on) { this.measure(); this.go(this.pageOf(el)); } else el.scrollIntoView({ block: 'center' });
	}
}
export const deck = new Deck();
