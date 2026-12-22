// Whether the song's picture is filling the screen. Opened from the player; the phone's back gesture closes it.
class Watch {
	open = $state(false);
	show() {
		if (this.open) return;
		this.open = true;
		history.pushState({ ...history.state, watch: true }, '');
	}
	hide() { if (!this.open) return; if (history.state?.watch) history.back(); else this.open = false; }
}
export const watch = new Watch();
