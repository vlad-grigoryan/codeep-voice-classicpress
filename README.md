# Codeep Voice: Text to Speech MP3 for Posts

Codeep Voice is free text to speech for ClassicPress. It reads your posts aloud in English, German, Spanish, French, Italian, Portuguese, Dutch or Polish, saves the narration as a real MP3 in your Media Library and puts a small "Listen to this article" player on the post.

The voice runs in your own browser, inside the admin. There is no account, no API key and no per-character fee, and your post text is not uploaded to any speech service.

## What you get

- A real **MP3 file** in your Media Library, attached to the post
- **Nine English voices**: Heart, Bella, Nicole, Sarah, Michael, Adam and Kristin (American), Emma and George (British)
- **Two voices each for German, Spanish, French, Italian, Portuguese, Dutch and Polish**, female and male. Dates, prices, times, units and abbreviations are read as words. Portuguese numbers follow Brazilian usage
- A **player** on the post, under 16 KB, which takes its font and colours from your theme
- A **download button** in that player, so a reader can keep the file
- A **Codeep Voice box in the classic editor**: voice a post, listen to it and stop the work without leaving the editor

Your visitors download the MP3 and the player, nothing else. You can also put the same file in a podcast feed or serve it from a CDN.

## Installation

1. Download the zip from the [latest release](https://github.com/vlad-grigoryan/codeep-voice-classicpress/releases/latest).
2. In ClassicPress, open **Plugins → Upload**, choose the zip, then install and activate it.
3. Open **Codeep Voice** in the admin menu on a desktop or laptop.
4. Press **Voice it** next to a post. The first time, the voice downloads and your computer is measured for about a minute.
5. Visit the post: the player is already there.

For a first try in English, choose **Kristin** in **Codeep Voice → Settings** and a short post. Kristin is the smallest download and the quickest voice on a computer without a graphics card.

Requires ClassicPress 2.0 and PHP 7.4 or later.

## Download size and speed

| Voices | One-time download |
| --- | --- |
| Kristin | about 60 MB |
| The other English voices | about 311 MB |
| All other languages | about 380 MB, once for all of them |

The audio is made on your computer, so the speed depends on it and on the length of the post. Graphics acceleration helps a lot with the larger English voices. The plugin's own screen shows an estimate for each post before you start, and you do it only once per post.

You can time a sentence on your computer before installing anything: [speed check](https://sdsoftware.io/check/).

## Frequently asked questions

### Does my post text get sent anywhere?

No. The text is turned into audio inside your browser. The only connection voicing needs after the voice has downloaded is to your own site, to save the MP3.

### Can I stop and continue later?

Yes. Progress is saved after every chunk, so pressing the button again continues from where it stopped.

### I edited a post. What happens to the audio?

The post is marked as out of date. The old file keeps playing until you make a new one.

### Where does the player show up?

Before the post by default. In Settings you can move it after the post, or place it yourself with the `[codeep_voice]` shortcode.

### Why are some parts of my post not read?

Code, tables, images, embedded videos and form fields are skipped on purpose. The Codeep Voice screen lists what will be skipped before you start. Image captions can be turned on in Settings.

### Can I change how the player looks?

Yes, with CSS custom properties:

```css
.entry-content {
  --codeep-voice-accent: #7c3aed;
  --codeep-voice-line: #e9d5ff;
  --codeep-voice-background: #faf5ff;
  --codeep-voice-box-radius: 10px;
  --codeep-voice-padding: .9em 1em;
}
```

For full control use `::part()` with `box`, `play`, `rate`, `button`, `title`, `seek`, `time` or `download`.

### Does it work on a phone?

The player does, for your readers. Make the audio on a desktop or laptop.

## External services

The plugin downloads voice files from Hugging Face (`huggingface.co`) once, when you first use a voice, and keeps them in your browser. Your post text is never sent there. See the Hugging Face [terms](https://huggingface.co/terms-of-service) and [privacy policy](https://huggingface.co/privacy).

- **Kokoro-82M**, Apache-2.0: the English voices except Kristin
- **Piper**: Kristin, trained on public domain LibriVox recordings
- **Supertonic 3** by Supertone, OpenRAIL-M: all voices in languages other than English, downloaded from the archive its authors keep. This license has [rules on use](https://huggingface.co/supertone-oss-archive/supertonic-3/blob/main/LICENSE) that apply to you, so read it before publishing with them

## License

GPLv2 or later. The bundled libraries and their licenses are listed in `readme.txt` and in `assets/js/vendor/licenses/`.

More about the plugin, with sound samples: [sdsoftware.io/codeep-voice-for-posts](https://sdsoftware.io/codeep-voice-for-posts/)
