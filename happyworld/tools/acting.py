"""How a line is said: who the voice belongs to, and what is going on inside when it is spoken. Used by voices.py"""
WHO = dict(   # everyone is a Seoul Korean and an adult
 bang=('Native Korean man from Seoul in his forties, host of a children\'s puppet programme. High, bright, elastic tenor voice, huge pitch range, theatrical', 230),
 band=('Native Korean man from Seoul in his late forties, fussy television floor manager. Dry, nasal, clipped mid-range voice, precise diction', 130),
 nubi=('Native Korean comedienne from Seoul, thirty-four years old, doing a loud, squeaky, bouncy puppet voice', 340),
 chuk=('Native Korean man from Seoul, about seventy, retired professor. Low, gravelly, unhurried bass voice that enjoys every word', 95),
 yeong=('Native Korean woman from Seoul in her fifties, worldly. Husky, smoky, low alto voice, languid and amused', 185),
 nugu=('Native Korean man from Seoul in his late twenties, timid. Soft, breathy, thin voice', 145),
 call=('Native Korean housewife from Seoul in her forties, on the telephone. Clear, polite, well brought up voice', 220),
 pd=('Native Korean man from Seoul in his fifties, vain television producer. Thick, hoarse baritone voice', 120))   # and the pitch the voice sits at, in Hz
HOW = dict(
 bright='beaming, over-the-top cheerful, sing-song, almost shouting with fake joy', crack='forcing a big smile while on the verge of panic and tears, voice trembling and cracking', cold='suddenly quiet, flat and menacing, slow, no smile at all', laugh='laughing hard while speaking, breathless forced laughter', confess='very quietly, sincerely, voice shaking, with long pauses',
 flat='completely deadpan, bored official announcement', prim='embarrassed, trying hard to keep his dignity, stiff and too fast', scold='sharp, irritated, scolding', hush='urgent nervous whisper', warm='softly, tenderly, truly moved', worry='worried, a little hurt, hesitating',
 whoop='screaming with excitement, giggling, out of breath', dizzy='euphoric, high, spaced out, voice swooping up and down, giggling', panic='panicking, shouting, lying badly',
 dry='very dry, slow, unimpressed sarcasm', smug='low, teasing, deeply pleased with himself, a smile in the voice, drawing out the words', giddy='secretly high and delighted, chuckling',
 bored='bored, dismissive, tired sigh', sly='teasing, suggestive, amused, low and slow, smiling', gossip='thrilled, scandalised gossip, rising pitch', lull='soft slow lullaby, half singing',
 shy='mumbling, embarrassed, trailing off', ice='sweet and polite but ice cold underneath', groan='groaning, dazed, just waking up with a terrible headache', ham='vain ham actor, thrilled to be on air, booming', sing='singing a happy children\'s song, melodic and bouncy')
TALK = dict(   # the street: hello, two answers, six mutterings (see game/lines.json)
 bang=dict(hi='bright', a='bright cold', m='bright crack whoop scold flat crack'), band=dict(hi='flat', a='bored flat', m='flat scold scold prim prim prim'), nubi=dict(hi='bright', a='flat bright', m='whoop laugh whoop whoop hush dizzy'),
 chuk=dict(hi='dry', a='dry dry', m='dry dry scold dry smug giddy'), yeong=dict(hi='sly', a='bored warm', m='gossip gossip gossip sly sly bored'), nugu=dict(hi='shy', a='shy confess', m='shy shy worry worry confess shy'))
# the first take that says the words and sounds like the same person is kept; see voices.py
