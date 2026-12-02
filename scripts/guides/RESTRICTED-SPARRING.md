# 剑盾制约比试攻略

目标：18属性各自五连胜参考，不宣称实测纪录或保证连胜。每队3只独立种类且携带道具不重复，按1号首发、2/3号后排列出4招、道具、特性、性格与努力值。可使用剑盾DLC及交换/HOME准备的宝可梦。

规则核对：
- 官方扩展包玩法介绍：https://swordshield.pokemon.com/en-us/expansionpass/features/
- 制约比试规则、回复与禁用名单：https://bulbapedia.bulbagarden.net/wiki/Restricted_Sparring
- 模式续航与配置原则：https://www.smogon.com/ingame/bc/restricted_sparring

队伍为独立整理的五连胜参考配置，未照抄网站示例队。中文名称及道具、招式基础说明复用项目现有数据。全部54个队伍位置已通过 @pkmn/sim 的 gen8battlestadiumsingles 合法性检查，另检验每队共享挑战属性。选用剑盾可以保留的招式，未依赖不能带入第八世代对战规则的旧世代技能。

界面数据：src/data/restricted-sparring.json。
合法性原始配置：scripts/guides/restricted-sparring-sets.json。
验证命令：在临时目录安装 @pkmn/sim，再运行 `node scripts/validate-restricted-sparring.cjs PATH_TO_PKMN_SIM`。

独立页面：/pokemon-counter/guides/restricted-sparring/。使用本项目SPA深链接；直接打开和刷新均可访问，不更改受保护的Vite/Worker运行时。入口为第五个攻略tab内的真实链接，打开新标签，保留原页面的查询状态。
