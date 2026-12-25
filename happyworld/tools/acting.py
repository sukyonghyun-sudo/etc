"""How a line is said: who the voice belongs to, and what is going on inside when it is spoken. Used by voices.py"""
WHO = dict(   # everyone is a Seoul Korean and an adult; nobody does a cartoon voice. The words are those of audition.py, where each of them was found
 bang=("Korean man in his mid forties, morning television host. Clearly male, warm bright tenor chest voice, a smile you can hear", 180),
 band=('Korean man in his late forties, strict civil servant. Dry, level baritone, crisp consonants, clipped', 125),
 nubi=('Korean woman in her mid thirties, comedian. Female, high lively voice with a scratchy edge, impulsive and blunt', 262),
 chuk=('Korean man, about seventy, retired professor. Low, gravelly, unhurried bass voice that enjoys every word', 92),
 yeong=('Korean woman, fifty, an elegant actress who has seen everything. Unmistakably feminine, smoky, rounded middle voice, lazy and teasing', 208),
 nugu=('Korean man, about forty, very shy. Male, light soft tenor, breathy and gentle, hesitant', 145),
 call=('Korean housewife in her forties, on the telephone. Clear, polite, well brought up voice', 222),
 oks=('Korean woman, seventy-eight, market-stall grandmother. Elderly female voice, slightly hoarse and creaky, loud, playful, laughs at her own jokes', 234),
 pd=('Korean man in his late fifties, tired arrogant television boss. Very low, thick, rough chest voice of a heavy smoker', 118))   # and the pitch the voice sits at, in Hz
REAL = 'Sounds like a real person talking, in the same voice and register as always, natural rhythm, no cartoon voice'
HOW = dict(
 bright='very cheerful and lively, a television smile that never switches off, quick', crack='forcing a smile while close to panic, voice slightly trembling', cold='suddenly quiet, flat and menacing, slow, no smile at all', laugh='laughing while speaking, a forced laugh', confess='very quietly, sincerely, voice shaking, with long pauses',
 flat='completely deadpan, bored official announcement', prim='embarrassed, trying hard to keep his dignity, stiff and too fast', scold='sharp, irritated, scolding', hush='urgent nervous whisper', warm='softly, tenderly, truly moved', worry='worried, a little hurt, hesitating',
 whoop='thrilled, loud, giggling', dizzy='euphoric, high, spaced out, voice swooping up and down, giggling', panic='panicking, blurting it out, lying badly',
 dry='very dry, slow, unimpressed sarcasm', smug='low, teasing, deeply pleased with himself, a smile in the voice, drawing out the words', giddy='secretly high and delighted, chuckling',
 bored='bored, dismissive, tired sigh', sly='teasing, suggestive, amused, low and slow, smiling', gossip='thrilled, scandalised gossip, rising pitch', lull='soft slow lullaby, half singing',
 shy='mumbling, embarrassed, trailing off', ice='sweet and polite but ice cold underneath', groan='groaning, dazed, just waking up with a terrible headache', ham='booming, impatient, giving orders', sing='singing a happy children\'s song, melodic and bouncy')
TALK = dict(   # the street: hello, two answers, six mutterings (see game/lines.json)
 bang=dict(hi='bright', a='bright cold', m='bright crack whoop scold flat crack'), band=dict(hi='flat', a='bored flat', m='flat scold scold prim prim prim'), nubi=dict(hi='bright', a='flat bright', m='whoop laugh whoop whoop hush dizzy'),
 chuk=dict(hi='dry', a='dry dry', m='dry dry scold dry smug giddy'), yeong=dict(hi='sly', a='bored warm', m='gossip gossip gossip sly sly bored'), nugu=dict(hi='shy', a='shy confess', m='shy shy worry worry confess shy'),
 oks=dict(m='sly gossip dry dry gossip sly'))   # and the landlady, who only ever talks to herself in the back room
# the first take that says the words and sounds like the same person is kept; see voices.py
