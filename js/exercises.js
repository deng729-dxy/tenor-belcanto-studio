/**
 * Tenor Bel Canto Studio — 17-Exercise Bel Canto Vocalise Library (5 Stages)
 *
 * Each note uses:
 *   deg: semitone offset from current tonic (0=1, 2=2, 4=3, 5=4, 7=5, 9=6, 11=7, 12=i, 14=2', 16=3')
 *   dur: duration in quarter-note beats
 *   staccato: optional boolean
 *   fermata: optional extra rubato stretch factor (e.g. 0.12 = +12% agogic hold)
 *   crescendo: optional 'messa' flag for Messa di Voce special handling
 *
 * Each chord in `chords`:
 *   beat: start beat within phrase
 *   dur: duration in beats
 *   type: 'I' | 'IV' | 'V' | 'V7' | 'vi' | 'ii' | 'I6'
 */
(function (global) {
  'use strict';

  const STAGES = [
    { id: 1, name: '开声唤醒', fullName: '阶段一：开声与气息唤醒' },
    { id: 2, name: '声区连贯', fullName: '阶段二：声区统一与连贯（Legato）' },
    { id: 3, name: '弹性灵巧', fullName: '阶段三：弹性、跳音与灵巧度' },
    { id: 4, name: '换声关闭', fullName: '阶段四：换声区攻坚与关闭（核心）' },
    { id: 5, name: '高音冷却', fullName: '阶段五：高音拓展与练后放松' }
  ];

  const EXERCISES = [
    // ==================== 阶段一：开声与气息唤醒 ====================
    {
      id: 'ex-1',
      num: 1,
      stage: 1,
      title: '弹唇五度连音',
      notation: '1 2 3 4 5 4 3 2 1',
      defaultBpm: 92,
      minBpm: 60,
      maxBpm: 140,
      defaultMinNote: 'C4',
      defaultMaxNote: 'G5',
      defaultDirection: 'up',
      defaultVowel: 'u',
      recommendedVowel: '弹唇 (Brr)',
      tip: '放松嘴唇与下巴，气息均匀托住，让气流自然带动唇颤',
      articulation: 'legato',
      accompanimentStyle: 'broken',
      notes: [
        { deg: 0, dur: 0.5 }, { deg: 2, dur: 0.5 }, { deg: 4, dur: 0.5 }, { deg: 5, dur: 0.5 },
        { deg: 7, dur: 0.5, fermata: 0.08 }, { deg: 5, dur: 0.5 }, { deg: 4, dur: 0.5 }, { deg: 2, dur: 0.5 },
        { deg: 0, dur: 1.5 }
      ],
      chords: [
        { beat: 0, dur: 2, type: 'I' },
        { beat: 2, dur: 2, type: 'V7' },
        { beat: 4, dur: 1.5, type: 'I' }
      ]
    },
    {
      id: 'ex-2',
      num: 2,
      stage: 1,
      title: '闭口哼鸣三度',
      notation: '1 2 3 2 1',
      defaultBpm: 84,
      minBpm: 56,
      maxBpm: 120,
      defaultMinNote: 'C4',
      defaultMaxNote: 'F5',
      defaultDirection: 'up',
      defaultVowel: 'i',
      recommendedVowel: 'm / ng',
      tip: '寻找眉心与鼻梁面罩震动，口腔内部保持微张含蓄空间',
      articulation: 'legato',
      accompanimentStyle: 'broken',
      notes: [
        { deg: 0, dur: 1 }, { deg: 2, dur: 1 }, { deg: 4, dur: 1, fermata: 0.06 },
        { deg: 2, dur: 1 }, { deg: 0, dur: 2 }
      ],
      chords: [
        { beat: 0, dur: 2, type: 'I' },
        { beat: 2, dur: 2, type: 'V7' },
        { beat: 4, dur: 2, type: 'I' }
      ]
    },
    {
      id: 'ex-3',
      num: 3,
      stage: 1,
      title: '五度下行叹气',
      notation: '5 4 3 2 1',
      defaultBpm: 80,
      minBpm: 54,
      maxBpm: 116,
      defaultMinNote: 'C4',
      defaultMaxNote: 'G5',
      defaultDirection: 'up',
      defaultVowel: 'u',
      recommendedVowel: 'u-o-a / mi-ma',
      tip: '借高位置带低音，如轻柔叹气般下行，稳定喉位不塌陷',
      articulation: 'legato',
      accompanimentStyle: 'lush',
      notes: [
        { deg: 7, dur: 1, fermata: 0.06 }, { deg: 5, dur: 1 }, { deg: 4, dur: 1 },
        { deg: 2, dur: 1 }, { deg: 0, dur: 2 }
      ],
      chords: [
        { beat: 0, dur: 2, type: 'I' },
        { beat: 2, dur: 2, type: 'V7' },
        { beat: 4, dur: 2, type: 'I' }
      ]
    },

    // ==================== 阶段二：声区统一与连贯（Legato） ====================
    {
      id: 'ex-4',
      num: 4,
      stage: 2,
      title: '意大利五母音连接',
      notation: '1 2 3 2 1 (i-e-a-o-u)',
      defaultBpm: 76,
      minBpm: 52,
      maxBpm: 110,
      defaultMinNote: 'C4',
      defaultMaxNote: 'G5',
      defaultDirection: 'up',
      defaultVowel: 'i',
      recommendedVowel: 'i-e-a-o-u',
      tip: '一口气平滑过渡 i-e-a-o-u，保持咽腔通道不变形，母音无缝衔接',
      articulation: 'legato',
      accompanimentStyle: 'lush',
      notes: [
        { deg: 0, dur: 1, label: 'i' },
        { deg: 2, dur: 1, label: 'e' },
        { deg: 4, dur: 1, label: 'a', fermata: 0.06 },
        { deg: 2, dur: 1, label: 'o' },
        { deg: 0, dur: 2, label: 'u' }
      ],
      chords: [
        { beat: 0, dur: 2, type: 'I' },
        { beat: 2, dur: 1, type: 'IV' },
        { beat: 3, dur: 1, type: 'V7' },
        { beat: 4, dur: 2, type: 'I' }
      ]
    },
    {
      id: 'ex-5',
      num: 5,
      stage: 2,
      title: '三度模进音阶',
      notation: '1 3 2 4 3 5 4 2 1',
      defaultBpm: 96,
      minBpm: 64,
      maxBpm: 140,
      defaultMinNote: 'C4',
      defaultMaxNote: 'G5',
      defaultDirection: 'up',
      defaultVowel: 'a',
      recommendedVowel: 'a / e',
      tip: '连贯如水流，小腹持续微对抗，三度跳进保持声音线条统一',
      articulation: 'legato',
      accompanimentStyle: 'alberti',
      notes: [
        { deg: 0, dur: 0.5 }, { deg: 4, dur: 0.5 },
        { deg: 2, dur: 0.5 }, { deg: 5, dur: 0.5 },
        { deg: 4, dur: 0.5 }, { deg: 7, dur: 0.5, fermata: 0.08 },
        { deg: 5, dur: 0.5 }, { deg: 2, dur: 0.5 },
        { deg: 0, dur: 1.5 }
      ],
      chords: [
        { beat: 0, dur: 1, type: 'I' },
        { beat: 1, dur: 1, type: 'V7' },
        { beat: 2, dur: 1, type: 'I' },
        { beat: 3, dur: 1, type: 'V7' },
        { beat: 4, dur: 1.5, type: 'I' }
      ]
    },
    {
      id: 'ex-6',
      num: 6,
      stage: 2,
      title: '波浪五度连音',
      notation: '1 2 3 4 5 4 3 2 1 (×2)',
      defaultBpm: 104,
      minBpm: 70,
      maxBpm: 148,
      defaultMinNote: 'C4',
      defaultMaxNote: 'A5',
      defaultDirection: 'up',
      defaultVowel: 'a',
      recommendedVowel: 'a / o',
      tip: '连续两遍一气呵成，换气不抬肩，保持流畅的波浪气息线条',
      articulation: 'legato',
      accompanimentStyle: 'broken',
      notes: [
        { deg: 0, dur: 0.5 }, { deg: 2, dur: 0.5 }, { deg: 4, dur: 0.5 }, { deg: 5, dur: 0.5 },
        { deg: 7, dur: 0.5 }, { deg: 5, dur: 0.5 }, { deg: 4, dur: 0.5 }, { deg: 2, dur: 0.5 },
        { deg: 0, dur: 0.5 }, { deg: 2, dur: 0.5 }, { deg: 4, dur: 0.5 }, { deg: 5, dur: 0.5 },
        { deg: 7, dur: 0.5, fermata: 0.08 }, { deg: 5, dur: 0.5 }, { deg: 4, dur: 0.5 }, { deg: 2, dur: 0.5 },
        { deg: 0, dur: 1.5 }
      ],
      chords: [
        { beat: 0, dur: 2, type: 'I' },
        { beat: 2, dur: 2, type: 'V7' },
        { beat: 4, dur: 2, type: 'I' },
        { beat: 6, dur: 2, type: 'V7' },
        { beat: 8, dur: 1.5, type: 'I' }
      ]
    },
    {
      id: 'ex-7',
      num: 7,
      stage: 2,
      title: '音准半音/邻音控制',
      notation: '1 2 1 3 1 4 1 5 4 3 2 1',
      defaultBpm: 88,
      minBpm: 60,
      maxBpm: 128,
      defaultMinNote: 'C4',
      defaultMaxNote: 'G5',
      defaultDirection: 'up',
      defaultVowel: 'i',
      recommendedVowel: 'i / e',
      tip: '精准音准与核心共鸣焦点，每次回到主音 1 都要稳住高位置不掉',
      articulation: 'legato',
      accompanimentStyle: 'alberti',
      notes: [
        { deg: 0, dur: 0.5 }, { deg: 2, dur: 0.5 },
        { deg: 0, dur: 0.5 }, { deg: 4, dur: 0.5 },
        { deg: 0, dur: 0.5 }, { deg: 5, dur: 0.5 },
        { deg: 0, dur: 0.5 }, { deg: 7, dur: 0.5, fermata: 0.08 },
        { deg: 5, dur: 0.5 }, { deg: 4, dur: 0.5 }, { deg: 2, dur: 0.5 },
        { deg: 0, dur: 1.5 }
      ],
      chords: [
        { beat: 0, dur: 2, type: 'I' },
        { beat: 2, dur: 1.5, type: 'IV' },
        { beat: 3.5, dur: 2, type: 'V7' },
        { beat: 5.5, dur: 1.5, type: 'I' }
      ]
    },

    // ==================== 阶段三：弹性、跳音与灵巧度 ====================
    {
      id: 'ex-8',
      num: 8,
      stage: 3,
      title: '轻巧五度跳音',
      notation: '1 3 5 3 1 (顿音)',
      defaultBpm: 108,
      minBpm: 72,
      maxBpm: 152,
      defaultMinNote: 'C4',
      defaultMaxNote: 'A5',
      defaultDirection: 'up',
      defaultVowel: 'a',
      recommendedVowel: 'ha / a',
      tip: '横膈膜轻弹，声带干脆闭合不漏气，每个音像轻点水面般富有弹性',
      articulation: 'staccato',
      accompanimentStyle: 'staccato',
      notes: [
        { deg: 0, dur: 0.5, staccato: true },
        { deg: 4, dur: 0.5, staccato: true },
        { deg: 7, dur: 0.5, staccato: true },
        { deg: 4, dur: 0.5, staccato: true },
        { deg: 0, dur: 1.0, staccato: true }
      ],
      chords: [
        { beat: 0, dur: 1, type: 'I' },
        { beat: 1, dur: 1, type: 'V7' },
        { beat: 2, dur: 1, type: 'I' }
      ]
    },
    {
      id: 'ex-9',
      num: 9,
      stage: 3,
      title: '跳连结合练习',
      notation: '1 3 5 3 1 (跳) + 1 2 3 4 5 4 3 2 1 (连)',
      defaultBpm: 104,
      minBpm: 70,
      maxBpm: 146,
      defaultMinNote: 'C4',
      defaultMaxNote: 'A5',
      defaultDirection: 'up',
      defaultVowel: 'a',
      recommendedVowel: 'a / i',
      tip: '把跳音建立的轻巧高位置直接带入后面的连音，切忌连音时变重变沉',
      articulation: 'mixed',
      accompanimentStyle: 'broken',
      notes: [
        { deg: 0, dur: 0.5, staccato: true },
        { deg: 4, dur: 0.5, staccato: true },
        { deg: 7, dur: 0.5, staccato: true },
        { deg: 4, dur: 0.5, staccato: true },
        { deg: 0, dur: 0.5, staccato: true },
        // Legato 5-note wave
        { deg: 0, dur: 0.5 }, { deg: 2, dur: 0.5 }, { deg: 4, dur: 0.5 }, { deg: 5, dur: 0.5 },
        { deg: 7, dur: 0.5, fermata: 0.08 }, { deg: 5, dur: 0.5 }, { deg: 4, dur: 0.5 }, { deg: 2, dur: 0.5 },
        { deg: 0, dur: 1.5 }
      ],
      chords: [
        { beat: 0, dur: 2.5, type: 'I' },
        { beat: 2.5, dur: 2, type: 'I' },
        { beat: 4.5, dur: 2, type: 'V7' },
        { beat: 6.5, dur: 1.5, type: 'I' }
      ]
    },
    {
      id: 'ex-10',
      num: 10,
      stage: 3,
      title: '快速三连音滚奏',
      notation: '1 3 5 3 5 i 5 3 1',
      defaultBpm: 116,
      minBpm: 76,
      maxBpm: 160,
      defaultMinNote: 'C4',
      defaultMaxNote: 'A5',
      defaultDirection: 'up',
      defaultVowel: 'a',
      recommendedVowel: 'a',
      tip: '喉咙彻底放松，靠气息推动颗粒感，高音 i 轻巧一掠而过不僵硬',
      articulation: 'legato',
      accompanimentStyle: 'rossini',
      notes: [
        { deg: 0, dur: 1 / 3 }, { deg: 4, dur: 1 / 3 }, { deg: 7, dur: 1 / 3 },
        { deg: 4, dur: 1 / 3 }, { deg: 7, dur: 1 / 3 }, { deg: 12, dur: 1 / 3, fermata: 0.08 },
        { deg: 7, dur: 1 / 3 }, { deg: 4, dur: 1 / 3 }, { deg: 0, dur: 1.5 }
      ],
      chords: [
        { beat: 0, dur: 1, type: 'I' },
        { beat: 1, dur: 1, type: 'I' },
        { beat: 2, dur: 1.5, type: 'I' }
      ]
    },

    // ==================== 阶段四：换声区攻坚与关闭（核心模块） ====================
    {
      id: 'ex-11',
      num: 11,
      stage: 4,
      title: '经典八度大琶音',
      notation: '1 3 5 i 5 3 1',
      defaultBpm: 86,
      minBpm: 58,
      maxBpm: 126,
      defaultMinNote: 'C4',
      defaultMaxNote: 'A5',
      defaultDirection: 'up',
      defaultVowel: 'a',
      recommendedVowel: 'a / o',
      tip: '跨越换声区，在 5 音处便提前预备关闭，高音 i 运用混合母音稳稳扣住',
      articulation: 'legato',
      accompanimentStyle: 'lush',
      notes: [
        { deg: 0, dur: 0.75 }, { deg: 4, dur: 0.75 }, { deg: 7, dur: 0.75 },
        { deg: 12, dur: 1.25, fermata: 0.14 },
        { deg: 7, dur: 0.75 }, { deg: 4, dur: 0.75 }, { deg: 0, dur: 1.5 }
      ],
      chords: [
        { beat: 0, dur: 2.25, type: 'I' },
        { beat: 2.25, dur: 1.25, type: 'I' },
        { beat: 3.5, dur: 1.5, type: 'V7' },
        { beat: 5.0, dur: 1.5, type: 'I' }
      ]
    },
    {
      id: 'ex-12',
      num: 12,
      stage: 4,
      title: '八度大跳下行',
      notation: '1 i 7 6 5 4 3 2 1',
      defaultBpm: 82,
      minBpm: 56,
      maxBpm: 120,
      defaultMinNote: 'C4',
      defaultMaxNote: 'A5',
      defaultDirection: 'up',
      defaultVowel: 'o',
      recommendedVowel: 'o / a',
      tip: '直接“挂”在高位置起音，切忌从下往上滑或挤；下行时保持头腔通道不丢',
      articulation: 'legato',
      accompanimentStyle: 'lush',
      notes: [
        { deg: 0, dur: 1 },
        { deg: 12, dur: 1.25, fermata: 0.12 },
        { deg: 11, dur: 0.5 }, { deg: 9, dur: 0.5 }, { deg: 7, dur: 0.5 },
        { deg: 5, dur: 0.5 }, { deg: 4, dur: 0.5 }, { deg: 2, dur: 0.5 },
        { deg: 0, dur: 1.5 }
      ],
      chords: [
        { beat: 0, dur: 2.25, type: 'I' },
        { beat: 2.25, dur: 1.5, type: 'IV' },
        { beat: 3.75, dur: 1.5, type: 'V7' },
        { beat: 5.25, dur: 1.5, type: 'I' }
      ]
    },
    {
      id: 'ex-13',
      num: 13,
      stage: 4,
      title: '连续九度大音阶',
      notation: '1 2 3 4 5 6 7 i 2 i 7 6 5 4 3 2 1',
      defaultBpm: 92,
      minBpm: 62,
      maxBpm: 136,
      defaultMinNote: 'C4',
      defaultMaxNote: 'A5',
      defaultDirection: 'up',
      defaultVowel: 'a',
      recommendedVowel: 'a / o',
      tip: '气息越往高越往下沉，腰腹扩张对抗，防止换声区撑大声或喉头上提',
      articulation: 'legato',
      accompanimentStyle: 'broken',
      notes: [
        { deg: 0, dur: 0.5 }, { deg: 2, dur: 0.5 }, { deg: 4, dur: 0.5 }, { deg: 5, dur: 0.5 },
        { deg: 7, dur: 0.5 }, { deg: 9, dur: 0.5 }, { deg: 11, dur: 0.5 }, { deg: 12, dur: 0.5 },
        { deg: 14, dur: 0.75, fermata: 0.12 },
        { deg: 12, dur: 0.5 }, { deg: 11, dur: 0.5 }, { deg: 9, dur: 0.5 }, { deg: 7, dur: 0.5 },
        { deg: 5, dur: 0.5 }, { deg: 4, dur: 0.5 }, { deg: 2, dur: 0.5 },
        { deg: 0, dur: 1.5 }
      ],
      chords: [
        { beat: 0, dur: 2, type: 'I' },
        { beat: 2, dur: 2, type: 'IV' },
        { beat: 4, dur: 2.25, type: 'V7' },
        { beat: 6.25, dur: 2, type: 'V7' },
        { beat: 8.25, dur: 1.5, type: 'I' }
      ]
    },
    {
      id: 'ex-14',
      num: 14,
      stage: 4,
      title: '强弱渐进长音（Messa di Voce）',
      notation: '1 (pp ＜ f ＞ pp · 4拍渐强 + 4拍渐弱)',
      defaultBpm: 66,
      minBpm: 48,
      maxBpm: 92,
      defaultMinNote: 'D4',
      defaultMaxNote: 'G5',
      defaultDirection: 'up',
      defaultVowel: 'a',
      recommendedVowel: 'a / o / i',
      tip: '极弱起音不漏气，渐强时靠气息密度而非挤压喉咙，渐弱保持面罩芯',
      articulation: 'messa',
      accompanimentStyle: 'lush',
      notes: [
        { deg: 0, dur: 8, messa: true }
      ],
      chords: [
        { beat: 0, dur: 2, type: 'I', dyn: 0.42 },
        { beat: 2, dur: 2, type: 'IV', dyn: 0.65 },
        { beat: 4, dur: 2, type: 'V7', dyn: 0.74 },
        { beat: 6, dur: 2, type: 'I', dyn: 0.40 }
      ]
    },

    // ==================== 阶段五：高音拓展与练后放松 ====================
    {
      id: 'ex-15',
      num: 15,
      stage: 5,
      title: '跳音直冲高音长音',
      notation: '1 3 5 i(延长) 5 3 1',
      defaultBpm: 96,
      minBpm: 66,
      maxBpm: 136,
      defaultMinNote: 'C4',
      defaultMaxNote: 'B5',
      defaultDirection: 'up',
      defaultVowel: 'a',
      recommendedVowel: 'a / o',
      tip: '前三个跳音轻弹蓄势，高音 i 落点精准，长音稳住混合母音空间不发散',
      articulation: 'mixed',
      accompanimentStyle: 'lush',
      notes: [
        { deg: 0, dur: 0.5, staccato: true },
        { deg: 4, dur: 0.5, staccato: true },
        { deg: 7, dur: 0.5, staccato: true },
        { deg: 12, dur: 2.5, fermata: 0.16 },
        { deg: 7, dur: 0.5 }, { deg: 4, dur: 0.5 }, { deg: 0, dur: 1.5 }
      ],
      chords: [
        { beat: 0, dur: 1.5, type: 'I' },
        { beat: 1.5, dur: 2.5, type: 'I' },
        { beat: 4.0, dur: 1.0, type: 'V7' },
        { beat: 5.0, dur: 1.5, type: 'I' }
      ]
    },
    {
      id: 'ex-16',
      num: 16,
      stage: 5,
      title: '罗西尼十度花腔',
      notation: '1 2 3 4 5 6 7 i 2 3 2 i 7 6 5 4 3 2 1',
      defaultBpm: 126,
      minBpm: 84,
      maxBpm: 168,
      defaultMinNote: 'C4',
      defaultMaxNote: 'B5',
      defaultDirection: 'up',
      defaultVowel: 'a',
      recommendedVowel: 'a',
      tip: '检验高声区通道解放度，轻巧流动、颗粒分明，高音 3 轻触即回',
      articulation: 'legato',
      accompanimentStyle: 'rossini',
      notes: [
        { deg: 0, dur: 0.5 }, { deg: 2, dur: 0.5 }, { deg: 4, dur: 0.5 }, { deg: 5, dur: 0.5 },
        { deg: 7, dur: 0.5 }, { deg: 9, dur: 0.5 }, { deg: 11, dur: 0.5 }, { deg: 12, dur: 0.5 },
        { deg: 14, dur: 0.5 }, { deg: 16, dur: 0.5, fermata: 0.10 }, { deg: 14, dur: 0.5 }, { deg: 12, dur: 0.5 },
        { deg: 11, dur: 0.5 }, { deg: 9, dur: 0.5 }, { deg: 7, dur: 0.5 }, { deg: 5, dur: 0.5 },
        { deg: 4, dur: 0.5 }, { deg: 2, dur: 0.5 }, { deg: 0, dur: 1.5 }
      ],
      chords: [
        { beat: 0, dur: 2, type: 'I' },
        { beat: 2, dur: 2, type: 'I' },
        { beat: 4, dur: 2, type: 'IV' },
        { beat: 6, dur: 2, type: 'V7' },
        { beat: 8, dur: 1.0, type: 'V7' },
        { beat: 9, dur: 1.5, type: 'I' }
      ]
    },
    {
      id: 'ex-17',
      num: 17,
      stage: 5,
      title: '练后声带冷却',
      notation: '5 4 3 2 1 (舒缓下行)',
      defaultBpm: 72,
      minBpm: 50,
      maxBpm: 100,
      defaultMinNote: 'C4',
      defaultMaxNote: 'E5',
      defaultDirection: 'down',
      defaultVowel: 'u',
      recommendedVowel: '哼鸣 / 轻声 u',
      tip: '用轻柔哼鸣或轻声 u，从 E5 缓缓下行至 C4，彻底卸下声带疲劳',
      articulation: 'legato',
      accompanimentStyle: 'lush',
      notes: [
        { deg: 7, dur: 1 }, { deg: 5, dur: 1 }, { deg: 4, dur: 1 },
        { deg: 2, dur: 1 }, { deg: 0, dur: 2.5 }
      ],
      chords: [
        { beat: 0, dur: 2, type: 'I' },
        { beat: 2, dur: 2, type: 'V7' },
        { beat: 4, dur: 2.5, type: 'I' }
      ]
    }
  ];

  // Precompute maxInterval and totalBeats for each exercise
  EXERCISES.forEach((ex) => {
    ex.maxInterval = Math.max(...ex.notes.map((n) => n.deg));
    ex.totalBeats = ex.notes.reduce((sum, n) => sum + n.dur, 0);
  });

  global.TenorStudio = global.TenorStudio || {};
  global.TenorStudio.STAGES = STAGES;
  global.TenorStudio.EXERCISES = EXERCISES;
})(window);
