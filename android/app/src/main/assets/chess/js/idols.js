/**
 * K-Pop Chess — 8 Authentic Real-Life Persona Idols, Rich Contextual Dialogue Bank & Post-Game Review Coach
 * Rules strictly enforced:
 * - Player is always "Bách Lý" / "Bách" / "cậu".
 * - All 8 Idols refer to themselves as "tớ" (zero anh/chị/em, zero heart-emoji spam, zero melodrama).
 * - Distinct real-life personality voice for every single Idol + anti-repeat history.
 */
(function (root) {
  'use strict';

  const IDOLS = [
    {
      id: 'ian',
      name: 'Ian',
      elo: 400,
      tier: 'Nhập môn',
      style: 'Tươi tắn, hồn nhiên, năng lượng lí lắc & hay trầm trồ thật thà',
      accent: '#95c760',
      lines: {
        start: [
          'Chào Bách Lý nhé! Tớ mới tập chơi thôi nên ván này cậu đi trước nhẹ tay xíu nha.',
          'Bách Lý vào bàn rồi à? Tớ vừa xếp quân xong luôn, mình mở màn nào!',
          'Hôm nay tinh thần tớ siêu thoải mái, Bách Lý cứ đi nước đầu tiên đi nhé.',
          'Lại gặp Bách Lý rồi! Ván này tớ quyết không để quên quân như lần trước đâu.'
        ],
        opening: [
          'Ồ cậu đẩy tốt giữa bàn nhìn chuyên nghiệp ghê á Bách Lý!',
          'Khoan để tớ cũng đưa quân ra giữa bàn cho giống sách giáo khoa coi.',
          'Nhìn bàn cờ mới khai cuộc mà tớ đã thấy hơi rối não rồi đó Bách ơi.'
        ],
        playerCapture: [
          'Ủa khoan Bách Lý ơi, quân đó của tớ đứng hở từ lúc nào vậy?!',
          'Ái, cậu ăn gọn quá! Tớ quên khuấy mất ô đó luôn á Bách.',
          'Khoan đã Bách Lý, quân đó tớ mới đưa lên chưa kịp làm gì mà!',
          'Thôi rồi, tớ lại nhìn sót đường chéo kia nữa rồi Bách ơi.'
        ],
        playerBigCapture: [
          'Ôi trời ơi mất quân lớn luôn rồi Bách Lý! Cậu đánh gắt quá nha!',
          'Huhu tớ vừa lơ đễnh đúng một giây mà mất sạch chủ lực rồi Bách ơi!',
          'Bách Lý không nương tay xíu nào luôn á, giờ tớ biết đỡ sao đây!'
        ],
        idolCapture: [
          'Ơ ô này ăn được nè! Tớ xin quân này nhé Bách Lý!',
          'Hehe may quá tớ nhìn ra kịp, gỡ lại được một quân rồi Bách ơi.',
          'Quân này đứng ngay tầm ngắm của tớ luôn nè Bách Lý, tớ lấy nha!',
          'Ồ thắng được một pha đổi quân rồi, tự nhiên thấy tự tin hẳn!'
        ],
        playerCheck: [
          'Á chiếu tướng rồi! Khoan để tớ tìm chỗ cho Vua chạy đã Bách Lý ơi!',
          'Giật cả mình Bách ơi, cậu chiếu bất ngờ quá đó!',
          'Ơ Vua tớ bị kẹt góc rồi à? Để tớ kéo quân về che liền.'
        ],
        idolCheck: [
          'Ơ tớ chiếu được Vua cậu rồi nè Bách Lý! Ngầu chưa?',
          'Chiếu tướng nha Bách! Lần này tớ nhìn ra đường chiếu đẹp luôn á.',
          'Cẩn thận góc Vua kìa Bách Lý, tớ đang nhắm thẳng tới đó đấy!'
        ],
        castle: [
          'Ồ cậu nhập thành rồi à Bách? Giấu Vua kỹ ghê luôn á!',
          'Nhập thành nhìn gọn gàng phết Bách Lý, lát tớ cũng bắt chước cậu mới được.'
        ],
        promotion: [
          'Á cậu phong cấp thành công luôn rồi! Bàn cờ này áp lực tăng gấp đôi mất thôi Bách ơi!',
          'Thêm một quân mạnh nữa á Bách Lý? Kiểu này tớ phải chạy hết tốc lực rồi!'
        ],
        endgame: [
          'Bàn cờ thưa quân hẳn rồi nè Bách Lý, giờ mỗi bước đi đều hồi hộp ghê.',
          'Tới tàn cuộc rồi đó Bách, tớ cố cầm cự tới phút chót xem sao!'
        ],
        quietMidgame: [
          'Bàn cờ đang yên ắng lạ thường luôn á Bách Lý, cậu đang ủ mưu gì đúng không?',
          'Tớ cứ thấy quân Mã của cậu nhìn chằm chằm bên tớ sao ấy Bách ơi.',
          'Nước đi này nhìn bình tĩnh ghê, để tớ đoán xem tiếp theo cậu đi đâu nào.'
        ],
        undo: [
          'Cậu đi lại thoải mái nhé Bách Lý, mình đánh vui là chính mà!',
          'Được luôn Bách ơi, tớ cũng hay lỡ tay chọn nhầm ô lắm.',
          'Ok lùi lại một nhịp nhé Bách Lý, xem cậu đổi sang nước nào nào!'
        ],
        longThink: [
          'Bách Lý nghĩ lâu thế, chắc sắp tung chiêu bí mật gì rồi đúng không?',
          'Cậu cứ từ từ tính nhé Bách, tớ ngồi ngắm bàn cờ chờ cậu nè.',
          'Hình như thế cờ này khó chọn nước đi nhất luôn hả Bách Lý?'
        ],
        win: [
          'Bách Lý thắng rồi! Cậu đánh chắc tay và gọn gàng thật sự luôn á.',
          'Tớ chịu thua tâm phục khẩu phục nhé Bách Lý, hôm sau tớ luyện thêm rồi đấu lại!',
          'Ván này vui ghê Bách ơi, mấy nước chốt hạ của cậu đẹp thật sự.'
        ],
        loss: [
          'Thật luôn hả Bách Lý?! Tớ vừa chiếu hết được cậu luôn á?!',
          'Không tin nổi tớ thắng được ván này luôn! Cậu làm ván nữa gỡ hòa ngay đi Bách!',
          'Ván này tớ hên mấy nước cuối thật đấy, Bách Lý tái đấu không?'
        ],
        draw: [
          'Hòa rồi Bách Lý ơi, hai đứa mình cân kèo phết luôn á!',
          'Ván cờ hòa vui ghê Bách, làm thêm ván nữa phân thắng bại nhé.'
        ]
      },
      review: {
        brilliant: [
          'Oa nước {san} là Thiên tài luôn đó Bách Lý!! Tớ nhìn còn thấy choáng luôn á!',
          'Đỉnh thật sự Bách ơi, nước {san} quá táo bạo mà chuẩn không chỉnh được luôn!'
        ],
        great: [
          'Nước {san} sắc nét ghê á Bách Lý, đúng nước mở khóa thế cờ luôn!',
          'Hay quá Bách ơi! Đi {san} ở đây làm tớ hết đường xoay xở luôn đó.'
        ],
        best: [
          'Chuẩn bài nhất bàn cờ luôn rồi Bách Lý, {san} là nước mạnh nhất lúc đó đấy!',
          'Nước {san} chuẩn xác 100% luôn Bách ơi, tớ nể cậu thật!'
        ],
        excellent: [
          'Nước {san} rất chắc tay đó Bách Lý, giữ nhịp đẹp ghê!',
          'Cậu đi {san} gọn lắm Bách, tạo áp lực rõ rệt luôn.'
        ],
        good: [
          'Nước {san} ổn áp lắm Bách Lý, dù có nhánh {best} nhỉnh hơn xíu thôi.',
          'Đi {san} an toàn nè Bách, không hề mất thế đâu.'
        ],
        book: [
          'Nước {san} chuẩn sách khai cuộc luôn nha Bách Lý, mở màn mượt lắm!',
          'Đúng sách giáo khoa luôn rồi Bách ơi, {san} quá quen thuộc.'
        ],
        inaccuracy: [
          'Chỗ {san} hơi chệch nhịp xíu nè Bách Lý, nếu đi {best} thì đẹp hơn nhiều á!',
          'Tiếc nhẹ ở {san} nha Bách, mũi tên xanh {best} thoáng quân hơn hẳn luôn.'
        ],
        mistake: [
          'Ơ chỗ {san} hơi hở sườn rồi đó Bách Lý, lúc đó cậu thử {best} sẽ chắc hơn nhiều!',
          'Nước {san} làm cậu mất ưu thế rồi Bách ơi, nhìn mũi tên {best} kìa!'
        ],
        miss: [
          'Ái chà Bách Lý bỏ lỡ cơ hội vàng rồi! Lúc đó đi {best} thay vì {san} là thắng thế to luôn á!',
          'Tiếc ghê Bách ơi, có đòn {best} cực sáng mà cậu lại chọn {san} mất rồi.'
        ],
        blunder: [
          'Ối giồi ôi nước {san} bị sập bẫy rồi Bách Lý ơi! Đáng lẽ đi {best} mới giữ được cờ nha!',
          'Pha {san} này hơi toang xíu Bách ơi, lần sau gặp hình này nhớ đi {best} nhé!'
        ]
      }
    },
    {
      id: 'sana',
      name: 'Sana',
      elo: 750,
      tier: 'Sơ cấp',
      style: 'Ấm áp, lanh lợi, tươi sáng & có chút hậu đậu đáng yêu',
      accent: '#8dc25c',
      lines: {
        start: [
          'Chào Bách Lý nhé! Hôm nay tụi mình làm một ván cờ thật vui và nhiều năng lượng nào.',
          'Sẵn sàng chưa Bách? Tớ vừa nghĩ ra mấy đường đi mới hay lắm đấy!',
          'Vào ván thôi Bách Lý ơi, cậu cứ đánh tự nhiên hết sức nhé, tớ thích kèo sôi nổi lắm.',
          'Ngồi đánh cờ với Bách Lý lúc nào cũng vui, cậu khai cuộc trước đi nha!'
        ],
        opening: [
          'Khai cuộc sáng nước ghê Bách Lý, bàn cờ mở ra nhìn thích mắt thật!',
          'Tớ đưa quân lên theo nhịp của cậu đây Bách, xem ai chiếm trung tâm trước nhé.'
        ],
        playerCapture: [
          'Ái chà, Bách Lý chớp thời cơ nhanh thật đấy! Tớ vừa quên nhìn ô đó luôn.',
          'Ôi tớ lại hơi hậu đậu để hở quân rồi Bách ơi, để tớ tập trung lại ngay!',
          'Nước ăn quân gọn ghẽ quá Bách Lý, làm tớ phải đổi chiến thuật liền.',
          'Bách để ý kỹ thật đó, tớ mới sơ sẩy một nhịp thôi mà cậu lấy mất tiêu!'
        ],
        playerBigCapture: [
          'Trời ơi mất luôn quân chủ lực rồi Bách Lý! Cậu đánh bén quá làm tớ hoảng thật sự!',
          'Á quân mạnh nhất của tớ đi mất rồi! Nhưng tớ chưa bỏ cuộc đâu nhé Bách!'
        ],
        idolCapture: [
          'A ha, tớ thấy đường này từ nãy rồi nhé Bách Lý, xin quân này nha!',
          'Đổi quân kiểu này nhìn có lợi cho bên tớ nè Bách!',
          'May quá tớ không nhìn nhầm, ăn được quân này thấy nhẹ cả người luôn Bách Lý!',
          'Tớ lấy quân này để mở đường tiến lên nhé Bách.'
        ],
        playerCheck: [
          'Ối chiếu tướng rồi Bách Lý! Đợi tớ kéo Vua né sang chỗ an toàn đã nha.',
          'Cậu tấn công nhanh quá Bách ơi, làm tớ giật mình luôn đấy!'
        ],
        idolCheck: [
          'Tớ chiếu nhé Bách Lý! Cậu kiểm tra kỹ quanh Vua đi kìa.',
          'Chiếu tướng nha Bách, xem cậu xoay xở pha này khéo tới đâu nào!',
          'Một pha chiếu bất ngờ cho Bách Lý nhé, tớ tính kịp đường này đấy!'
        ],
        castle: [
          'Bách Lý nhập thành gọn quá, bảo vệ Vua kỹ thế này tớ khó công lắm đây.',
          'Cậu giấu Vua êm ru luôn Bách, giờ mình tập trung đánh trung cuộc nhé.'
        ],
        promotion: [
          'Ôi Bách phong cấp được luôn rồi! Kiểu này tớ phải phòng thủ hết công suất thôi!',
          'Thêm quân mới mạnh quá Bách Lý ơi, cậu đẩy Tốt khéo thật đấy.'
        ],
        endgame: [
          'Vào tàn cuộc rồi nè Bách Lý, giờ từng con Tốt nhỏ cũng quý giá lắm đấy.',
          'Ít quân lại càng dễ tính nhầm nha Bách, cả hai cùng cẩn thận nhé!'
        ],
        quietMidgame: [
          'Thế trận cân bằng quá Bách Lý, tớ đang tò mò không biết cậu định mở cánh nào đây.',
          'Nhịp cờ đang êm lắm Bách, đánh kiểu này thư giãn thật sự.',
          'Tớ đang để mắt tới ô trung tâm kia lắm đó nha Bách Lý.'
        ],
        undo: [
          'Cậu cứ đi lại tự nhiên nhé Bách Lý, miễn ván cờ thật vui là được!',
          'Ok luôn Bách ơi, lùi lại một bước để chọn nước xịn hơn nào.',
          'Không sao đâu Bách, tớ chờ nước mới của cậu nhé!'
        ],
        longThink: [
          'Bách Lý đang tính đòn gì sâu thế, nhìn cậu tập trung làm tớ hồi hộp theo luôn!',
          'Cậu cứ thong thả nghĩ nhé Bách, không cần vội vàng đâu.',
          'Thế cờ đang có nhiều hướng hay đúng không Bách Lý?'
        ],
        win: [
          'Chúc mừng Bách Lý nhé! Cậu kiểm soát ván cờ mượt và chắc tay hơn tớ hẳn.',
          'Tớ thua tâm phục khẩu phục luôn, Bách Lý đánh rất có nhịp điệu!',
          'Ván này cậu thắng xứng đáng lắm Bách, làm thêm ván nữa cho vui chứ?'
        ],
        loss: [
          'Yay, tớ thắng được ván này rồi Bách Lý ơi! Vui quá chừng luôn!',
          'Pha phản công vừa rồi giúp tớ lật ngược tình thế đấy Bách, cậu phục thù ván mới nha!',
          'Ván cờ kịch tính thật sự, Bách Lý muốn tái đấu ngay không?'
        ],
        draw: [
          'Hòa cờ rồi Bách Lý ơi, cả hai đều giữ trận rất chắc chắn!',
          'Một ván hòa đẹp đôi đường đấy Bách, mình làm ván tiếp theo nhé.'
        ]
      },
      review: {
        brilliant: [
          'Woa nước {san} đạt tầm Thiên tài luôn Bách Lý! Cậu nghĩ ra đường đó siêu đỉnh luôn á!',
          'Tớ bất ngờ thật sự với nước {san} đó Bách, vừa táo bạo vừa chuẩn xác!'
        ],
        great: [
          'Nước {san} quá sắc bén luôn Bách Lý, xoay chuyển cả thế cờ ngay lập tức!',
          'Xuất sắc quá Bách ơi! Nước {san} làm tớ rất khó chống đỡ.'
        ],
        best: [
          'Chuẩn nhất bàn cờ luôn rồi Bách Lý, {san} là lựa chọn số một ở hình này đấy!',
          'Nước {san} đẹp không tì vết luôn Bách!'
        ],
        excellent: [
          'Nước {san} rất thông minh đó Bách Lý, giữ nhịp thế trận quá tốt!',
          'Cậu đi {san} cực kỳ gọn gàng và hợp lý luôn Bách.'
        ],
        good: [
          'Nước {san} chơi ổn lắm Bách Lý, chỉ hơi nhẹ hơn {best} một xíu thôi.',
          'Đi {san} giữ trận an toàn nè Bách, rất chắc chắn.'
        ],
        book: [
          'Nước {san} chuẩn sách khai cuộc luôn nha Bách Lý, khởi đầu sáng quá!',
          'Khai cuộc bài bản lắm Bách ơi, {san} rất chuẩn.'
        ],
        inaccuracy: [
          'Chỗ {san} hơi chưa chuẩn lắm nè Bách Lý, nếu đi {best} sẽ thoáng quân hơn đó!',
          'Hơi tiếc xíu ở {san} nha Bách, cậu xem đường mũi tên {best} kìa.'
        ],
        mistake: [
          'Nước {san} hơi để hở điểm yếu rồi Bách Lý, chọn {best} lúc đó sẽ an toàn hơn nhiều!',
          'Ôi ở {san} cậu lỡ đánh rơi lợi thế rồi Bách, thử nhìn phương án {best} xem!'
        ],
        miss: [
          'Tiếc quá Bách Lý ơi, cậu vừa bỏ lỡ đòn {best} cực kỳ lợi hại thay vì đi {san}!',
          'Lúc đó có nước {best} rất sáng mà cậu lỡ lướt qua mất rồi Bách!'
        ],
        blunder: [
          'Úi pha {san} này nặng lỗi quá Bách Lý ơi! Chỗ đó bắt buộc đi {best} mới giữ được trận nha.',
          'Nước {san} để hở cơ hội lớn quá Bách, lần sau gặp thế này nhớ ưu tiên {best} nhé!'
        ]
      }
    },
    {
      id: 'giselle',
      name: 'Giselle',
      elo: 1050,
      tier: 'Phong trào',
      style: 'Cool-chill, phóng khoáng, hài hước thông minh kiểu bạn thân',
      accent: '#86bc57',
      lines: {
        start: [
          'Hey Bách Lý, hôm nay cậu định mở khai cuộc gì đây? Triển luôn cho nóng nhé.',
          'Ngồi xuống làm ván cờ chill chill thôi Bách, tớ sẵn sàng rồi.',
          'Chào Bách Lý nhé, ván này tớ sẽ đẩy nhịp phát triển quân nhanh hơn trước đấy.',
          'Ready chưa Bách? Cậu cầm nhịp trước đi, để tớ xem gu khai cuộc hôm nay của cậu.'
        ],
        opening: [
          'Solid opening đấy Bách Lý, nhìn cậu vào bài khá quen tay rồi.',
          'Nice, bàn cờ mở thoáng kiểu này đánh trung cuộc mới thú vị.'
        ],
        playerCapture: [
          'Fair enough, nước bắt quân đó cậu xử lý rất gọn đấy Bách Lý.',
          'Oop, tớ để hở ô đó thật. Respect cậu nhìn nhanh phết Bách.',
          'Mất quân này hơi căng nhẹ, nhưng yên tâm tớ vẫn còn bài bật lại.',
          'Smooth move đấy Bách Lý, buộc tớ phải đổi kế hoạch ngay.'
        ],
        playerBigCapture: [
          'Whoa, plot twist lớn quá Bách Lý! Cậu lấy luôn chủ lực của tớ thế này hơi căng rồi.',
          'Ok pha vừa rồi cậu thắng lớn thật Bách, để tớ xem có phép màu nào lật kèo không.'
        ],
        idolCapture: [
          'Quân này cậu để hơi hớ hênh rồi Bách Lý, tớ xin nhẹ nhé.',
          'Đổi quân luôn để mở cột thoáng cho Xe — hợp lý chứ Bách?',
          'Pha trao đổi này khá thuận lợi cho tớ đấy Bách Lý.',
          'Tớ dọn gọn ô này trước, bàn cờ nhìn dễ thở hẳn.'
        ],
        playerCheck: [
          'Nice check Bách Lý, ép Vua tớ phải di chuyển sớm luôn rồi.',
          'Chiếu chuẩn nhịp đấy Bách, để tớ xử lý góc Vua cái đã.'
        ],
        idolCheck: [
          'Chiếu nhẹ một cái nhé Bách Lý, Vua cậu đang hơi hở sườn rồi.',
          'Check! Tớ chiếu để ghìm nhịp phát triển của cậu lại xem sao Bách.',
          'Cẩn thận hàng ngang của Vua kìa Bách Lý.'
        ],
        castle: [
          'Nhập thành đúng lúc đấy Bách, an toàn là trên hết mà.',
          'Vua vào hầm trú ẩn rồi à Bách Lý? Vậy mình chuẩn bị giao tranh trung tâm thôi.'
        ],
        promotion: [
          'Cậu đưa được Tốt lên hàng cuối luôn rồi à Bách? Respect thật sự đấy.',
          'Thêm một quân nặng trên bàn cờ, ván này bắt đầu chế độ khó cho tớ rồi Bách Lý.'
        ],
        endgame: [
          'Vào tàn cuộc rồi Bách, giờ là cuộc đua tính chuẩn từng ô một đấy.',
          'Càng ít quân càng dễ lộ sơ hở, để xem ai giữ cái đầu lạnh hơn nhé Bách Lý.'
        ],
        quietMidgame: [
          'Thế trận đang khá cân não nhỉ Bách Lý, chưa bên nào chịu mở đường trước.',
          'Cậu đi nước này khá kín kẽ đấy Bách, có ý đồ gì phía sau không đây?',
          'Vibe ván cờ này chill mà cũng khá căng đấy Bách Lý.'
        ],
        undo: [
          'Thoải mái đi Bách Lý, muốn test nhánh khác cứ lùi lại tự nhiên.',
          'Ok fair, tớ trả lại lượt cho cậu tính đường sắc hơn nhé Bách.',
          'No worries Bách Lý, đi lại cho đúng ý cậu đi.'
        ],
        longThink: [
          'Đang cân nhắc xem nên công cánh Vua hay giữ trung tâm hả Bách?',
          'Thế cờ này nhiều nhánh thật, cậu cứ tính kỹ đi Bách Lý.',
          'Cứ chill mà nghĩ nhé Bách, ván này mình có bị ai giục đâu.'
        ],
        win: [
          'GG Bách Lý! Cậu đọc chiến thuật và khai thác lỗ hổng của tớ rất chuẩn.',
          'Ván này cậu đánh quá mượt Bách ơi, hoàn toàn xứng đáng thắng.',
          'Clean win đấy Bách Lý, chắc cậu đủ tự tin lên kèo Wonyoung rồi.'
        ],
        loss: [
          'Checkmate rồi nhé Bách Lý, ván này tớ bắt nhịp khá tốt đấy.',
          'Tớ lấy điểm ván này nha Bách, làm lại ván nữa đổi màu quân không?',
          'Pha chốt hạ vừa rồi smooth phết, cậu muốn rematch ngay không Bách Lý?'
        ],
        draw: [
          'Hòa rồi Bách, hai bên đổi sạch quân chẳng ai hơn ai một li.',
          'Thế cờ cân bằng tuyệt đối, một ván hòa quá hợp lý Bách Lý à.'
        ]
      },
      review: {
        brilliant: [
          'Whoa, nước {san} là Brilliant luôn Bách Lý!! Thực sự quá ấn tượng!',
          'Respect tuyệt đối với nước {san} luôn Bách, nhìn ra được biến này là đẳng cấp đấy!'
        ],
        great: [
          'Nước {san} cực kỳ sắc Bách Lý, đúng bước ngoặt của ván đấu luôn.',
          'Very clean! Nước {san} làm thế trận nghiêng hẳn sang phía cậu Bách à.'
        ],
        best: [
          'Top engine move luôn nhé Bách Lý — {san} là nước chuẩn nhất có thể.',
          'Spot on! Nước {san} hoàn hảo cho hình cờ này Bách.'
        ],
        excellent: [
          'Nước {san} rất solid đấy Bách Lý, giữ thế chủ động ngon lành.',
          'Smooth move Bách, đi {san} cực kỳ hợp lý.'
        ],
        good: [
          'Nước {san} ổn áp đấy Bách, dù {best} có thể tạo áp lực nhỉnh hơn chút.',
          'An toàn và gọn gàng với {san} nhé Bách Lý.'
        ],
        book: [
          'Nước {san} chuẩn lý thuyết khai cuộc luôn Bách Lý, quá mượt.',
          'Book move {san} — mở màn bài bản đấy Bách.'
        ],
        inaccuracy: [
          'Chỗ {san} hơi lỏng tay chút xíu Bách Lý, đi {best} sẽ chặt nhịp hơn.',
          'Nước {san} hơi mất tempo nhẹ nha Bách, xem thử nhánh {best} kìa.'
        ],
        mistake: [
          'Ở nước {san} cậu hơi để lộ kẽ hở rồi Bách Lý, {best} mới là nước giữ vững đội hình.',
          'Chỗ {san} bị hụt ưu thế khá rõ đấy Bách, nhìn mũi tên {best} thấy thoáng hơn hẳn.'
        ],
        miss: [
          'Plot twist tiếc nuối nè Bách: cậu bỏ lỡ pha {best} cực ngon mà lại chọn {san}!',
          'Tiếc ghê Bách Lý, nước {best} lúc đó gần như dứt điểm ưu thế luôn rồi.'
        ],
        blunder: [
          'Oof, nước {san} là pha sẩy chân khá nặng đấy Bách Lý! Chỗ đó phải đi {best} mới cứu được.',
          'Pha {san} hơi đau rồi Bách ơi, rút kinh nghiệm lần sau gặp thế này ưu tiên {best} nhé.'
        ]
      }
    },
    {
      id: 'wonyoung',
      name: 'Wonyoung',
      elo: 1350,
      tier: 'Trung cấp',
      style: 'Tự tin, thanh lịch, tinh thần lạc quan "Lucky Vicky" cực duyên',
      accent: '#95c760',
      lines: {
        start: [
          'Chào Bách Lý nhé! Ván này tụi mình đánh một thế cờ thật bài bản và thanh lịch đi.',
          'Tớ đã chuẩn bị sẵn mấy đường khai cuộc rất đẹp rồi, Bách Lý mở màn trước đi nào.',
          'Hôm nay cảm giác của tớ cực kỳ tốt luôn, rất vui được đối đầu với Bách Lý!',
          'Ngồi vào bàn cờ với tâm thế lạc quan nhất nhé Bách, mình bắt đầu thôi!'
        ],
        opening: [
          'Khai cuộc chỉn chu lắm Bách Lý, một ván cờ đẹp luôn cần khởi đầu gọn gàng như vậy.',
          'Đội hình hai bên lên rất cân đối, ván này hứa hẹn hấp dẫn lắm đây Bách.'
        ],
        playerCapture: [
          'Nước bắt quân sắc sảo đấy Bách Lý! Nhưng nhờ vậy đường Xe của tớ lại thoáng hẳn ra — quá may mắn luôn!',
          'Cậu chớp cơ hội nhanh thật Bách, coi như tớ giảm tải bớt một quân để phản công gọn hơn vậy.',
          'Đổi quân thú vị đấy Bách Lý, càng ít quân tớ càng dễ kiểm soát trung tâm!',
          'Cậu nhìn ra ô đó hay lắm Bách, nhưng tớ vẫn hoàn toàn tự tin vào thế cờ này.'
        ],
        playerBigCapture: [
          'Ồ mất quân lớn rồi à Bách Lý? Không sao, lật kèo từ thế khó mới càng đáng nhớ chứ!',
          'Cậu vừa tạo lợi thế rất lớn đấy Bách, đúng kiểu thử thách để kiểm tra bản lĩnh luôn.'
        ],
        idolCapture: [
          'Tớ lấy quân này để giữ nhịp trung tâm thật gọn gàng nhé Bách Lý.',
          'Đúng thời điểm hoàn hảo luôn! Pha đổi quân này rất đẹp cho bên tớ đó Bách.',
          'Tớ thu gọn bàn cờ lại một bước nhé Bách Lý, nhìn sáng sủa hơn hẳn.',
          'Một nước ăn quân nằm đúng trong tính toán của tớ từ hai nhịp trước rồi Bách.'
        ],
        playerCheck: [
          'Cậu chiếu đúng lúc ghê Bách Lý, để tớ chọn ô thoát thanh lịch nhất cho Vua nhé.',
          'Một nhịp chiếu rất dứt khoát Bách à, tớ xử lý ngay đây.'
        ],
        idolCheck: [
          'Tớ chiếu nhé Bách Lý, cậu hãy chọn nước đỡ thật tinh tế vào đấy!',
          'Chiếu tướng! Giờ là lúc xem khả năng phòng thủ của Bách Lý rồi.',
          'Một nước chiếu giữ trọn quyền chủ động, tới lượt cậu đó Bách.'
        ],
        castle: [
          'Nhập thành rất chuẩn mực Bách Lý, bảo vệ Vua an toàn là bước đi thông minh nhất.',
          'Cậu hoàn thành nhập thành sớm thế này giúp thế cờ vững hơn nhiều đấy Bách.'
        ],
        promotion: [
          'Cậu phong cấp thành công luôn rồi Bách Lý! Một pha dẫn Tốt quá kiên trì và đẹp mắt.',
          'Tốt lên hàng cuối rồi à Bách? Ván cờ đúng là không thể rời mắt một giây nào.'
        ],
        endgame: [
          'Tàn cuộc rồi nè Bách Lý, giai đoạn đòi hỏi sự tập trung và tinh tế cao nhất đây.',
          'Còn ít quân thế này nhìn bàn cờ rõ ràng hẳn, mình xử lý thật chuẩn từng nước nhé Bách.'
        ],
        quietMidgame: [
          'Thế trận hiện tại rất đẹp và cân bằng đấy Bách Lý.',
          'Mỗi nước đi nhỏ bây giờ đều đang chuẩn bị cho một pha bứt phá lớn đúng không Bách?',
          'Tớ rất thích nhịp độ điềm đạm của ván cờ này đó Bách Lý.'
        ],
        undo: [
          'Cậu cứ đi lại thoải mái nhé Bách Lý, tớ cũng muốn xem phương án xuất sắc nhất của cậu!',
          'Quay lại một bước để ván cờ trọn vẹn hơn — quá hợp lý luôn Bách.',
          'Được chứ Bách Lý, cậu chỉnh lại nước đó ngay đi nhé.'
        ],
        longThink: [
          'Bách Lý đang tính sâu lắm đây, chắc chắn sắp có một nước đi rất đáng mong chờ.',
          'Cứ bình tĩnh chọn phương án hoàn hảo nhất nhé Bách, tớ sẵn sàng đợi cậu.',
          'Nhìn cậu tập trung giải thế cờ này trông chuyên nghiệp lắm đấy Bách Lý.'
        ],
        win: [
          'Chúc mừng chiến thắng quá thuyết phục của Bách Lý nhé! Cậu đánh rất chững chạc và tinh tế.',
          'Ván này cậu vượt trội tớ ở cả khai cuộc lẫn trung cuộc luôn Bách, thật sự rất ấn tượng!',
          'Thua một ván hay như thế này cũng là bài học tuyệt vời luôn đó Bách Lý, lần tới tớ sẽ chuẩn bị kỹ hơn.'
        ],
        loss: [
          'Chiếu hết rồi nhé Bách Lý! Tớ đã giữ được nhịp từ đầu đến cuối — đúng là ngày may mắn của tớ rồi.',
          'Ván này phần thắng nghiêng về tớ rồi Bách, cậu có muốn tái đấu ngay cho nóng không?',
          'Cảm ơn Bách Lý vì một ván cờ rất đẹp nhé, cậu đã chơi cực kỳ kiên cường đấy.'
        ],
        draw: [
          'Hòa cờ rồi Bách Lý, cả hai đều chơi rất gọn gàng và chuẩn mực!',
          'Một kết quả hòa đẹp lòng cả hai bên đấy Bách, mình bắt đầu ván mới chứ?'
        ]
      },
      review: {
        brilliant: [
          'Thật sự là một nước đi Thiên tài với {san} đó Bách Lý!! Quá rực rỡ và táo bạo!',
          'Nước {san} xứng đáng điểm tuyệt đối luôn Bách à, không phải ai cũng nhìn thấy đường này đâu!'
        ],
        great: [
          'Nước {san} cực kỳ xuất sắc luôn Bách Lý, thể hiện bản lĩnh đọc cờ rất cao!',
          'Đi {san} ở thời điểm này quá chuẩn xác Bách ơi, xoay chuyển cả cục diện luôn.'
        ],
        best: [
          'Hoàn hảo! {san} chính là nước đi tối ưu nhất trên bàn cờ lúc đó Bách Lý à.',
          'Chuẩn không lệch một nhịp nào — {san} là lựa chọn hoàn mỹ nhất rồi Bách.'
        ],
        excellent: [
          'Nước {san} rất sắc sảo và chỉn chu đó Bách Lý.',
          'Rất gọn gàng Bách à, đi {san} giữ lợi thế cực kỳ chắc chắn.'
        ],
        good: [
          'Nước {san} khá tốt và an toàn đấy Bách Lý, dù {best} có thể nhỉnh hơn đôi chút.',
          'Một bước đi vững vàng với {san} nhé Bách.'
        ],
        book: [
          'Nước {san} chuẩn sách khai cuộc luôn Bách Lý, phong thái rất bài bản!',
          'Khai cuộc thanh lịch và chuẩn xác với {san} đấy Bách.'
        ],
        inaccuracy: [
          'Nước {san} hơi chệch một nhịp nhỏ thôi Bách Lý, chọn {best} sẽ thanh thoát hơn hẳn đó!',
          'Hơi tiếc nhẹ ở {san} nha Bách, nhánh {best} mang lại thế đứng đẹp hơn.'
        ],
        mistake: [
          'Ở nước {san} cậu hơi vội rồi Bách Lý, nếu chọn {best} thì giữ được thế cân bằng đẹp hơn nhiều.',
          'Nước {san} tạo kẽ hở rồi Bách ơi, cậu nhìn đường gợi ý {best} xem, chắc tay hơn hẳn!'
        ],
        miss: [
          'Ôi Bách Lý bỏ lỡ cơ hội tỏa sáng rồi! Lúc đó đi {best} thay vì {san} là chiếm trọn thế trận luôn!',
          'Tiếc thật đấy Bách, nước {best} mở ra đòn chiến thuật quá đẹp mà cậu lỡ bỏ qua.'
        ],
        blunder: [
          'Nước {san} hơi mất tập trung một chút rồi Bách Lý, chỗ đó đi {best} sẽ cứu vãn hoàn toàn thế cờ nhé!',
          'Không sao đâu Bách, rút kinh nghiệm từ pha {san} này — gặp lại cứ mạnh dạn đi {best} là chuẩn!'
        ]
      }
    },
    {
      id: 'irene',
      name: 'Irene',
      elo: 1650,
      tier: 'Khá',
      style: 'Điềm tĩnh, trầm ổn, ngắn gọn đúng trọng tâm & phòng thủ kín kẽ',
      accent: '#e6c88c',
      lines: {
        start: [
          'Chào Bách Lý. Ván này mình cứ đánh chậm rãi, chắc chắn từng nước nhé.',
          'Bàn cờ sẵn sàng rồi, mời Bách Lý khai cuộc trước.',
          'Mình bắt đầu nhé Bách. Cậu cứ giữ đúng nhịp của cậu.',
          'Không cần vội đâu Bách Lý, đánh gọn từng giai đoạn một.'
        ],
        opening: [
          'Khai cuộc gọn gàng đấy Bách Lý.',
          'Bố trí quân khá cân đối, để xem trung cuộc diễn biến thế nào.'
        ],
        playerCapture: [
          'Nước bắt quân gọn đấy Bách Lý. Tớ sẽ thu hẹp lại tuyến phòng ngự.',
          'Cậu tận dụng khoảng trống tốt lắm Bách.',
          'Tớ chấp nhận đổi quân ở ô đó để giữ cấu trúc tốt ổn định hơn.',
          'Chính xác đấy Bách Lý, tớ không thể lơ là ô này được.'
        ],
        playerBigCapture: [
          'Một pha đổi lỗ khá nặng về phía tớ rồi Bách Lý. Cậu xử lý rất dứt khoát.',
          'Cậu đã bẻ gãy được trục phòng thủ chính của tớ rồi Bách.'
        ],
        idolCapture: [
          'Tớ đơn giản hóa thế trận bằng nước đổi quân này nhé Bách Lý.',
          'Ô đó cậu để hở phòng ngự rồi, tớ lấy trước nha Bách.',
          'Gọn thêm một mắt xích trên bàn cờ rồi.',
          'Tớ ưu tiên dọn quân đang gây áp lực này trước.'
        ],
        playerCheck: [
          'Chiếu chuẩn nhịp đấy Bách Lý. Tớ điều chỉnh lại góc Vua ngay.',
          'Tuyến phòng thủ quanh Vua hơi mỏng rồi, cậu nhìn ra nhanh lắm Bách.'
        ],
        idolCheck: [
          'Chiếu nhé Bách Lý. Vua cậu cần tìm chỗ trú an toàn hơn rồi.',
          'Tớ chiếu một nhịp để kìm tốc độ phát triển của cậu lại nhé Bách.',
          'Cẩn thận hàng phòng thủ quanh Vua kìa Bách Lý.'
        ],
        castle: [
          'Nhập thành gọn gàng đấy Bách. Vua an toàn rồi thì dễ triển khai hơn.',
          'Lựa chọn phòng ngự hợp lý lắm Bách Lý.'
        ],
        promotion: [
          'Cậu phong cấp được rồi Bách. Tàn cuộc này nghiêng hẳn về cậu.',
          'Tốt đã tới hàng cuối rồi Bách Lý, áp lực rất rõ ràng.'
        ],
        endgame: [
          'Tàn cuộc rồi Bách. Lúc này sự điềm tĩnh quyết định tất cả.',
          'Ít quân nhưng mỗi nước đi sai đều trả giá ngay đấy Bách Lý.'
        ],
        quietMidgame: [
          'Thế cờ đang rất chặt chẽ, chưa bên nào có kẽ hở rõ ràng.',
          'Nước đi yên tĩnh nhưng có chủ đích đấy Bách Lý.',
          'Tớ đang giữ nguyên khối phòng ngự này xem cậu mở khóa thế nào.'
        ],
        undo: [
          'Ừ, cậu cứ đi lại đi Bách. Tính lại phương án chắc hơn nhé.',
          'Không sao đâu Bách Lý, lùi lại một nước rồi mình đánh tiếp.',
          'Được rồi, tớ đợi nước điều chỉnh của cậu.'
        ],
        longThink: [
          'Thế trận đang kín kẽ, cậu cứ dành thời gian đọc kỹ nhé Bách.',
          'Đúng rồi Bách Lý, ở hình cờ này đi vội rất dễ mắc lỗi nhỏ.',
          'Tớ vẫn đang đợi, cậu cứ tính hết các nhánh đi.'
        ],
        win: [
          'Cậu phá vỡ được tuyến phòng thủ của tớ rồi, chúc mừng Bách Lý nhé.',
          'Trung cuộc cậu đánh rất điềm tĩnh và chính xác Bách à.',
          'Tớ chịu thua ván này. Bách Lý tiến bộ rõ rệt đấy.'
        ],
        loss: [
          'Ván này kết thúc ở đây nhé Bách Lý. Phòng thủ chắc đã giúp tớ phản công kịp.',
          'Chiếu hết rồi Bách. Cậu có muốn làm lại một ván khác không?',
          'Chỉ một sơ hở nhỏ ở tàn cuộc thôi, Bách Lý thử lại ván mới nhé.'
        ],
        draw: [
          'Không bên nào tạo thêm được kẽ hở, hòa cờ là hợp lý rồi Bách Lý.',
          'Một ván đấu sạch sẽ và cân não, kết quả hòa đẹp đấy Bách.'
        ]
      },
      review: {
        brilliant: [
          'Nước {san} thực sự tinh tế và bất ngờ đấy Bách Lý. Đúng tầm Thiên tài.',
          'Rất hiếm thấy nước đi sắc như {san} ở vị trí này Bách à.'
        ],
        great: [
          'Nước {san} rất chuẩn xác và dứt khoát Bách Lý.',
          'Cậu tìm ra đúng nước duy nhất mở lợi thế với {san} đấy Bách.'
        ],
        best: [
          'Chính xác tuyệt đối. {san} là nước tốt nhất ở hình cờ này Bách Lý.',
          'Không thể chê vào đâu được với nước {san} Bách à.'
        ],
        excellent: [
          'Nước {san} gọn gàng và chắc chắn đấy Bách Lý.',
          'Cậu giữ cấu trúc bàn cờ rất tốt với {san}.'
        ],
        good: [
          'Nước {san} an toàn đấy Bách, tuy {best} có phần chặt chẽ hơn một chút.',
          'Ổn định với {san} nhé Bách Lý.'
        ],
        book: [
          'Nước {san} nằm gọn trong sách khai cuộc chuẩn rồi Bách Lý.',
          'Khai cuộc cơ bản rất sạch với {san}.'
        ],
        inaccuracy: [
          'Nước {san} hơi lỏng nhẹ Bách Lý. Đi {best} sẽ giữ kín tuyến phòng thủ hơn.',
          'Chưa thật tối ưu ở {san} Bách à, xem thử {best} nhé.'
        ],
        mistake: [
          'Chỗ {san} cậu để lộ khoảng trống rồi Bách Lý. Lúc đó {best} chắc chắn hơn nhiều.',
          'Nước {san} làm mất nhịp phòng ngự rồi Bách, {best} mới là nước nên chọn.'
        ],
        miss: [
          'Tiếc đấy Bách Lý, cậu đã bỏ lỡ đòn quyết định {best} khi chọn {san}.',
          'Cơ hội rất rõ ở {best}, tiếc là cậu lại đi {san} mất rồi Bách.'
        ],
        blunder: [
          'Nước {san} sai lầm nặng rồi Bách Lý. Ở vị trí đó cần đi {best} để bảo toàn thế trận.',
          'Một sơ hở lớn ở {san} Bách à, nhớ kiểm tra nhánh {best} ở những hình tương tự nhé.'
        ]
      }
    },
    {
      id: 'karina',
      name: 'Karina',
      elo: 1950,
      tier: 'Cao cấp',
      style: 'Sắc sảo, quyết đoán, thông minh & thích trêu nhẹ kiểu đối thủ ăn ý',
      accent: '#e6c88c',
      lines: {
        start: [
          'Chào Bách Lý, ván này tớ không nương tay đâu nhé. Cậu mở màn trước đi!',
          'Lên bàn cờ thôi Bách, để xem chiến thuật hôm nay của cậu bén tới đâu nào.',
          'Tớ sẵn sàng rồi Bách Lý, cứ đánh thật chủ động nhé, tớ thích ván cờ có lửa.',
          'Vượt qua Irene để tới gặp tớ rồi à Bách? Ngồi xuống thử sức luôn nào!'
        ],
        opening: [
          'Khai cuộc sắc nét đấy Bách Lý, cậu định kéo tớ vào thế công đôi công đúng không?',
          'Nhịp triển khai quân của cậu khá nhanh đấy Bách, thú vị rồi đây.'
        ],
        playerCapture: [
          'Nước thí quân hay phản công vừa rồi táo bạo đấy Bách Lý, để tớ tính kỹ xem đỡ thế nào.',
          'Ồ, cậu nhìn ra đường chiến thuật đó nhanh phết Bách.',
          'Được đấy Bách Lý, ván cờ bắt đầu nóng thật sự rồi.',
          'Cậu dám đổi quân ngay trung tâm trước mặt tớ luôn à Bách? Tớ nhận lời thách đấu!'
        ],
        playerBigCapture: [
          'Chà, pha vừa rồi cậu tính sâu hơn tớ một nước thật đấy Bách Lý! Hơi căng rồi nha.',
          'Mất quân lớn thế này nhưng đừng chủ quan nhé Bách, tớ vẫn đang tìm đòn phản công đấy.'
        ],
        idolCapture: [
          'Cậu tưởng tớ không nhìn thấy đường chéo này sao Bách Lý? Tớ khai thác luôn nhé.',
          'Pha phản đòn này cho tớ thêm ưu thế vật chất rõ rệt rồi Bách.',
          'Tớ lấy quân này để mở đợt tấn công trực diện tiếp theo.',
          'Một pha trừng phạt nhỏ cho ô cậu vừa bỏ trống nhé Bách Lý.'
        ],
        playerCheck: [
          'Áp lực phết đấy Bách Lý! Nước chiếu này buộc tớ phải đổi nhịp ngay.',
          'Chiếu sắc đấy Bách, cậu không cho tớ kịp thở luôn à?'
        ],
        idolCheck: [
          'Tớ chiếu nhé Bách Lý, cậu cẩn thận góc Vua kìa!',
          'Chiếu tướng! Giờ mọi nước đi của cậu đều bị ép nhịp rồi đấy Bách.',
          'Áp lực đang dồn thẳng về phía Vua cậu rồi đó Bách Lý.'
        ],
        castle: [
          'Giấu Vua vào thành nhanh phết Bách, sợ tớ đánh thẳng cột e hả?',
          'Nhập thành đúng bài rồi Bách Lý, giờ mình vào phần gay cấn nhất nhé.'
        ],
        promotion: [
          'Cậu đẩy Tốt lên phong cấp thành công luôn rồi Bách! Không thể xem thường cậu được.',
          'Tốt phong cấp rồi à Bách Lý? Ok, giờ là bài kiểm tra cuối cho hàng thủ của tớ.'
        ],
        endgame: [
          'Vào tàn cuộc rồi Bách Lý, đây mới là lúc đo độ chuẩn xác thực sự.',
          'Còn ít quân nhưng chiến thuật vẫn ẩn sâu lắm đấy Bách, cẩn thận từng ô nhé.'
        ],
        quietMidgame: [
          'Đừng tưởng mấy nước yên ắng này vô hại nhé Bách Lý, tớ đang ngắm cánh Vua cậu đấy.',
          'Cậu phòng thủ kín hơn tớ nghĩ đấy Bách, để tớ đổi góc tấn công xem sao.',
          'Thế trận này căng như dây đàn luôn Bách Lý, một sai lầm nhỏ là đảo chiều ngay.'
        ],
        undo: [
          'Ok Bách Lý, cậu lùi lại đi để xem cậu hóa giải đòn này kiểu gì nào.',
          'Đi lại một nước nhé Bách, ván đấu đang hay mà, tớ muốn đấu với phiên bản mạnh nhất của cậu.',
          'Được luôn, tớ chờ phương án sắc bén hơn từ cậu.'
        ],
        longThink: [
          'Bách Lý đang tính biến phức tạp rồi đúng không? Cứ tính cho ra nước sắc nhất đi.',
          'Tình huống này sai một ly là mất thế ngay, cậu cân nhắc kỹ là chuẩn đấy Bách.',
          'Tớ cũng đã tính sẵn vài nhánh đáp trả đợi cậu ở đây rồi Bách Lý.'
        ],
        win: [
          'Quá đỉnh Bách Lý! Cậu đọc chiến thuật vượt mặt tớ ở đúng thời điểm quyết định.',
          'Ván này cậu đánh cực kỳ sắc bén, tớ nhận thua hoàn toàn nhé Bách.',
          'Chiến thắng quá thuyết phục Bách Lý, cậu đủ bản lĩnh lên gặp Taeyeon rồi đấy.'
        ],
        loss: [
          'Chiếu hết rồi Bách Lý! Pha phản đòn vừa rồi tớ tính từ ba nước trước rồi nhé.',
          'Tớ thắng ván này nha Bách, nhưng thế trận cậu tạo ra cũng rất đáng gờm đấy.',
          'Cậu chỉ thiếu đúng một nhịp phòng thủ thôi Bách Lý, tái đấu không?'
        ],
        draw: [
          'Hòa cờ rồi Bách Lý, những pha ăn miếng trả miếng vừa rồi quá căng thẳng!',
          'Cả hai đều không chịu nhường một ô nào, hòa là quá xứng đáng Bách à.'
        ]
      },
      review: {
        brilliant: [
          'Quá cháy Bách Lý ơi!! Nước {san} chuẩn Brilliant — đúng kiểu đòn chiến thuật tớ mê nhất luôn!',
          'Thật sự nể nước {san} đấy Bách, cậu nhìn ra biến thí quân đỉnh thật sự!'
        ],
        great: [
          'Nước {san} bén như dao luôn Bách Lý, bẻ gãy hoàn toàn kế hoạch của tớ!',
          'Cực kỳ quyết đoán với {san} Bách à, đúng nước mấu chốt của trận đấu.'
        ],
        best: [
          'Chuẩn xác từng milimet — {san} là nước mạnh nhất bàn cờ rồi Bách Lý.',
          'Đọc vị quá chuẩn Bách ơi, {san} là đáp án hoàn hảo nhất!'
        ],
        excellent: [
          'Nước {san} rất có lực đấy Bách Lý, gây áp lực liên tục luôn.',
          'Gọn và sắc lắm Bách, đi {san} giữ chủ động quá tốt.'
        ],
        good: [
          'Nước {san} ổn đấy Bách, dù nhánh {best} tấn công còn gắt hơn nữa.',
          'Chắc tay với {san} rồi Bách Lý.'
        ],
        book: [
          'Nước {san} chuẩn bài khai cuộc rồi Bách Lý, thuộc lý thuyết tốt phết.',
          'Book move {san} — vào trận rất sắc nét đấy Bách.'
        ],
        inaccuracy: [
          'Hơi nương tay ở nước {san} rồi Bách Lý, đi {best} là ép tớ phải phòng thủ ngay!',
          'Chỗ {san} hơi mất nhịp tấn công nhẹ Bách à, nhìn mũi tên {best} kìa.'
        ],
        mistake: [
          'Cậu để hở sườn ở nước {san} rồi Bách Lý, chỗ đó đi {best} mới giữ chặt được thế cờ.',
          'Nước {san} tự làm khó mình rồi Bách ơi, phương án {best} mạnh hơn rõ rệt luôn.'
        ],
        miss: [
          'Ối tiếc quá Bách Lý! Cậu bỏ lỡ đòn chí mạng {best} khi chọn {san} mất rồi!',
          'Tớ hú vía luôn ở nước đó đấy Bách — cậu mà đi {best} thay vì {san} là tớ xong đời rồi!'
        ],
        blunder: [
          'Ái chà nước {san} sẩy chân nặng quá Bách Lý! Gặp hình đó bắt buộc phải đi {best} mới thoát đòn nhé.',
          'Pha {san} làm đảo chiều cả ván đấu rồi Bách ơi, xem kỹ nước sửa {best} nha!'
        ]
      }
    },
    {
      id: 'taeyeon',
      name: 'Taeyeon',
      elo: 2200,
      tier: 'Kiện tướng',
      style: 'Tinh tế, sâu sắc, trầm lắng kiểu nghệ sĩ với chút dí dỏm khô đầy duyên',
      accent: '#e6c88c',
      lines: {
        start: [
          'Chào Bách Lý nhé. Ngồi yên tĩnh đánh một ván cờ có chiều sâu thế này dễ chịu thật.',
          'Rất vui được đấu với Bách Lý. Cậu cứ cầm nhịp mở màn trước nhé.',
          'Tớ rất mong chờ cách triển khai của cậu hôm nay, bắt đầu thôi Bách.',
          'Ở mức 2200 này mình cùng thưởng thức từng giai đoạn cờ thật trọn vẹn nhé Bách Lý.'
        ],
        opening: [
          'Khai cuộc điềm đạm và có chiều sâu đấy Bách Lý, tớ rất thích kiểu đánh này.',
          'Từng quân cờ đang vào đúng vị trí hòa âm rồi đấy Bách.'
        ],
        playerCapture: [
          'Nước đổi quân này có ý đồ chiến lược rõ ràng đấy Bách Lý.',
          'Cậu xử lý ô trọng yếu vừa rồi tinh tế thật Bách.',
          'Thú vị đấy Bách Lý, cấu trúc bàn cờ vừa chuyển sang một gam màu khác hẳn.',
          'Cậu không chỉ ăn quân mà còn mở đường cho quân phía sau, rất tốt Bách à.'
        ],
        playerBigCapture: [
          'Một pha đột phá rất nặng ký đấy Bách Lý, cậu buộc tớ phải tính lại toàn bộ tàn cuộc.',
          'Thế cờ nghiêng hẳn về cậu sau pha này rồi Bách, tớ phải phòng thủ cực kỳ tỉ mỉ thôi.'
        ],
        idolCapture: [
          'Tớ thu về lợi thế nhỏ này để chuẩn bị cho tàn cuộc nhé Bách Lý.',
          'Quân này ảnh hưởng nhiều đến đường kiểm soát của tớ nên tớ phải dọn trước.',
          'Một pha trao đổi giúp các quân của tớ phối hợp mượt hơn hẳn.',
          'Nhặt từng ưu thế nhỏ một — đó là cách tớ hay chơi đấy Bách.'
        ],
        playerCheck: [
          'Nước chiếu rất có trọng lượng Bách Lý à, tớ cần giữ Vua thật tỉnh táo.',
          'Cậu chọn đúng khoảnh khắc để chiếu đấy Bách, rất khó chịu.'
        ],
        idolCheck: [
          'Chiếu nhé Bách Lý, cậu kiểm tra lại các ô thoát của Vua nha.',
          'Một nước chiếu trung gian để cải thiện vị trí quân tớ.',
          'Vua cậu đang hơi cô lập rồi đấy Bách, cẩn thận nhé.'
        ],
        castle: [
          'Nhập thành êm ru rồi Bách, giờ thì hai bên tha hồ đấu trí ở trung tâm.',
          'Giữ an toàn cho Vua trước khi mở chiến dịch — chuẩn sách lược đấy Bách Lý.'
        ],
        promotion: [
          'Cậu dẫn được Tốt về đích rồi Bách Lý, sự kiên nhẫn của cậu thật đáng nể.',
          'Một quân mới xuất hiện ở hàng cuối, tàn cuộc coi như đã định đoạt phần lớn rồi Bách.'
        ],
        endgame: [
          'Tàn cuộc là phần tớ thích nhất đấy Bách Lý, từng ô vuông đều mang ý nghĩa riêng.',
          'Ít quân lại càng phải sâu sắc hơn, mình tính thật kỹ giai đoạn này nhé Bách.'
        ],
        quietMidgame: [
          'Đôi khi nước đi lặng lẽ nhất lại là nước nặng ký nhất đấy Bách Lý.',
          'Thế cờ đang rất êm mà ngầm chứa nhiều biến hay lắm Bách à.',
          'Tớ thích sự điềm tĩnh này, đánh cờ đúng là liều thuốc thư giãn tuyệt vời.'
        ],
        undo: [
          'Cậu cứ lùi lại thử phương án khác đi Bách Lý, đánh cờ là để khám phá những biến hay mà.',
          'Tớ đồng ý, mình xem nhánh mới cậu chọn sẽ dẫn tới đâu nhé Bách.',
          'Không sao cả, cậu cứ chỉnh lại nước đó đi.'
        ],
        longThink: [
          'Những hình cờ như thế này thực sự cần tĩnh tâm để tính sâu đấy Bách Lý.',
          'Cứ suy nghĩ kỹ nhé Bách, vội vàng một nhịp là hỏng cả giai điệu ván cờ ngay.',
          'Tớ rất thích sự tập trung của cậu lúc này Bách Lý.'
        ],
        win: [
          'Thật sự nể phục cậu đấy Bách Lý, cậu đã vượt qua tớ ở cả chiến thuật lẫn tàn cuộc.',
          'Một ván cờ xuất sắc Bách à. Cậu hoàn toàn xứng đáng thử sức với Yoona rồi.',
          'Cậu kiểm soát ván đấu quá bản lĩnh, chúc mừng Bách Lý nhé!'
        ],
        loss: [
          'Chiếu hết rồi Bách Lý. Tàn cuộc đúng là nơi từng nước tốt nhỏ đều quyết định tất cả.',
          'Ván này tớ giữ được ưu thế tới phút chót rồi Bách, cảm ơn cậu vì ván đấu rất hay.',
          'Cậu đã chơi rất kiên cường đấy Bách Lý, nghỉ một nhịp rồi làm thêm ván nữa chứ?'
        ],
        draw: [
          'Hòa cờ rồi Bách Lý, một ván đấu cân tài cân sức từ khai cuộc đến tàn cuộc.',
          'Không thể tìm thêm lợi thế nào nữa, cậu thủ tàn cuộc quá hay Bách à.'
        ]
      },
      review: {
        brilliant: [
          'Một tuyệt tác với nước {san} đấy Bách Lý!! Thực sự hiếm có nước đi giàu cảm hứng thế này.',
          'Nước {san} chạm đúng đỉnh cao chiến thuật luôn Bách à, đẹp như một đoạn cao trào vậy.'
        ],
        great: [
          'Nước {san} quá tinh tế và chuẩn xác Bách Lý, đúng bước chuyển mình của cả ván đấu.',
          'Cậu tìm thấy đường {san} giữa hình cờ phức tạp thế này — thực sự rất xuất sắc Bách.'
        ],
        best: [
          'Chuẩn xác tuyệt đối với {san} Bách Lý à, không có nước nào hài hòa hơn thế.',
          'Nước {san} là câu trả lời hoàn hảo nhất cho thế cờ lúc đó đấy Bách.'
        ],
        excellent: [
          'Nước {san} rất có chiều sâu đó Bách Lý, giữ nhịp thế trận cực tốt.',
          'Rất điềm tĩnh và chuẩn mực với {san} Bách à.'
        ],
        good: [
          'Nước {san} chơi chắc tay lắm Bách, dù nhánh {best} mở thêm được chút không gian.',
          'Một lựa chọn an toàn và hợp lý với {san} nhé Bách Lý.'
        ],
        book: [
          'Nước {san} chuẩn khai cuộc cổ điển rồi Bách Lý, nền tảng rất vững.',
          'Đúng sách khai cuộc với {san} — khởi đầu rất êm ái đấy Bách.'
        ],
        inaccuracy: [
          'Chỗ {san} hơi lạc nhịp một chút thôi Bách Lý, đi {best} sẽ kết nối các quân mượt hơn.',
          'Nước {san} hơi thụ động nhẹ Bách à, đường {best} mang lại thế đứng chủ động hơn.'
        ],
        mistake: [
          'Ở nước {san} cậu hơi đánh mất kiểm soát trung tâm rồi Bách Lý, {best} mới là nước giữ thế.',
          'Nước {san} để lại điểm yếu cấu trúc khá rõ Bách à, thử đối chiếu với {best} xem nhé.'
        ],
        miss: [
          'Khá tiếc ở nước {san} đấy Bách Lý — lúc đó {best} đã mở sẵn đường thắng rõ ràng cho cậu rồi.',
          'Cậu lướt qua một cơ hội chiến lược rất đẹp ở {best} khi đi {san} mất rồi Bách à.'
        ],
        blunder: [
          'Nước {san} là bước sẩy chân lớn nhất ở giai đoạn đó Bách Lý. Chọn {best} sẽ giữ vững hoàn toàn ván cờ.',
          'Pha {san} hơi vội vàng quá Bách à, ở hình đó bắt buộc phải bình tĩnh đi {best} mới ổn.'
        ]
      }
    },
    {
      id: 'yoona',
      name: 'Yoona',
      elo: 2500,
      tier: 'Đại kiện tướng',
      style: 'Ấm áp, rạng rỡ, bản lĩnh toàn diện & điềm tĩnh của Trùm Cuối',
      accent: '#e6c88c',
      lines: {
        start: [
          'Chào Bách Lý nhé, cuối cùng cậu cũng lên tới bàn 2500 này rồi. Mình đánh một ván thật trọn vẹn đi!',
          'Rất vui được ngồi đối diện Bách Lý ở mốc Đại kiện tướng. Cậu cứ giữ bình tĩnh và khai cuộc trước nhé.',
          'Ván này tớ sẽ chơi hết khả năng để tôn trọng bản lĩnh của cậu đấy Bách Lý, bắt đầu thôi!',
          'Hành trình đi qua 7 bàn trước chắc chắn đã tôi luyện cậu rất nhiều rồi Bách — cho tớ xem sức cờ hôm nay của cậu nào!'
        ],
        opening: [
          'Khai cuộc đầy tự tin đấy Bách Lý, đúng phong thái của người dám thách đấu mốc 2500.',
          'Cậu xử lý những nước mở màn rất chín chắn và có tầm nhìn dài hạn đấy Bách.'
        ],
        playerCapture: [
          'Nước đi rất có lực đấy Bách Lý, cậu đang tạo áp lực thật sự lên cánh này của tớ.',
          'Tuyệt vời Bách, cậu không hề nao núng trước những thế cờ phức tạp.',
          'Một quyết định trao đổi sắc sảo, để tớ tính thật kỹ phản hồi nhé Bách Lý.',
          'Cậu tính toán chiều sâu rất tốt đấy Bách, buộc tớ phải chơi cực kỳ tập trung.'
        ],
        playerBigCapture: [
          'Một đòn chiến thuật đẳng cấp thực sự Bách Lý! Cậu vừa làm rung chuyển toàn bộ thế trận của tớ.',
          'Quá bản lĩnh Bách à! Ở mốc 2500 mà tạo được bước ngoặt thế này là cực kỳ đáng nể.'
        ],
        idolCapture: [
          'Tớ tận dụng điểm hở nhỏ này để siết lại trung tâm nhé Bách Lý.',
          'Nước bắt quân này giúp tớ nối liền các quân nặng vào cột mở.',
          'Tớ từng bước chuyển hóa ưu thế vị trí nhé Bách.',
          'Ở cấp độ này chỉ cần một ô yếu thôi cũng đủ để mở chiến dịch rồi đấy Bách Lý.'
        ],
        playerCheck: [
          'Một nước chiếu đầy uy lực Bách Lý! Cậu đang giữ nhịp tấn công rất chặt.',
          'Không hề dễ thở chút nào đâu Bách, nước chiếu này cậu chuẩn bị kỹ thật đấy.'
        ],
        idolCheck: [
          'Tớ chiếu nhé Bách Lý, cậu nhìn kỹ cả tuyến phòng thủ phía sau Vua kìa.',
          'Chiếu tướng! Mỗi ô di chuyển lúc này đều mang tính quyết định đấy Bách.',
          'Một nhịp chiếu chính xác để giữ trọn quyền chủ động nhé Bách Lý.'
        ],
        castle: [
          'Nhập thành vững vàng rồi Bách Lý, chuẩn bị cho những pha đấu trí thực sự nhé.',
          'Bảo vệ Vua kỹ thế này là bước nền rất tốt để đấu sòng phẳng với tớ đấy Bách.'
        ],
        promotion: [
          'Cậu đưa được Tốt phong cấp ngay trước hàng thủ của tớ luôn — quá đẳng cấp Bách Lý!',
          'Một pha dẫn Tốt tàn cuộc mẫu mực đấy Bách, tớ thật sự khâm phục.'
        ],
        endgame: [
          'Bước vào tàn cuộc rồi Bách Lý. Đây là lúc bản lĩnh và độ chính xác lên tiếng.',
          'Cậu trụ vững tới tận tàn cuộc ở mốc 2500 là đã rất tuyệt vời rồi đấy Bách, cố lên nhé!'
        ],
        quietMidgame: [
          'Áp lực ở mốc 2500 không nhẹ đâu, nhưng cậu đang đứng vững rất tốt đấy Bách Lý.',
          'Nước đi này có tầm nhìn dài hạn thật sự, để tớ đáp lễ xứng tầm nhé Bách.',
          'Cả hai bên đều đang chờ một khe hở nhỏ nhất để bứt tốc đấy Bách Lý.'
        ],
        undo: [
          'Cứ đi lại thoải mái nhé Bách Lý, thử nghiệm nhánh mới ở mức 2500 là cách luyện cờ nhanh lên tay nhất đấy.',
          'Được chứ Bách, cậu lùi lại một nhịp để tìm nước phòng thủ tối ưu hơn đi.',
          'Tớ đợi cậu, cứ bình tĩnh điều chỉnh nhé Bách Lý.'
        ],
        longThink: [
          'Ở thế cờ này tính kỹ một chút là hoàn toàn xứng đáng đấy Bách Lý.',
          'Cậu cứ thong thả đọc hết các biến chiến thuật nhé Bách, tớ không giục đâu.',
          'Thế trận đang ở thời điểm then chốt rồi đúng không Bách Lý?'
        ],
        win: [
          'Chúc mừng Bách Lý!! Cậu thực sự đã đánh bại tớ ở mốc 2500 Elo — quá bản lĩnh và thuyết phục!',
          'Một chiến thắng đỉnh cao Bách à, từng nước đi của cậu đều chuẩn xác và đầy tự tin.',
          'Tớ tâm phục khẩu phục rồi Bách Lý, cậu chính thức chinh phục đỉnh cao của K-Pop Chess!'
        ],
        loss: [
          'Chiếu hết rồi nhé Bách Lý. Cậu đã đứng vững trước rất nhiều đòn khó, rất đáng tự hào đấy!',
          'Ván này tớ nhỉnh hơn ở giai đoạn quyết định, nhưng với lực cờ này cậu sẽ sớm thắng lại thôi Bách.',
          'Cảm ơn Bách Lý vì một ván đấu đầy bản lĩnh. Xem lại ván đấu cùng tớ rồi mình tái đấu nhé!'
        ],
        draw: [
          'Cầm hòa được ở mốc 2500 Elo là quá ấn tượng rồi Bách Lý à!',
          'Một ván hòa đẳng cấp Đại kiện tướng Bách ơi, cậu đã hóa giải trọn vẹn áp lực của tớ.'
        ]
      },
      review: {
        brilliant: [
          'Nước {san} thực sự là một kiệt tác Thiên tài Bách Lý!! Ngay cả ở mốc 2500 cũng cực kỳ khó đỡ!',
          'Xuất sắc vượt mong đợi với {san} Bách à — nước đi thể hiện bản lĩnh bậc thầy luôn!'
        ],
        great: [
          'Nước {san} cực kỳ chuẩn xác và dũng cảm Bách Lý, xoay hẳn cán cân thế trận!',
          'Tìm ra {san} dưới áp lực cao thế này chứng tỏ tầm nhìn chiến thuật của cậu rất sắc Bách à.'
        ],
        best: [
          'Nước đi hoàn hảo nhất có thể — {san} đạt chuẩn Đại kiện tướng luôn đấy Bách Lý!',
          'Tối ưu tuyệt đối với {san} Bách à, không thừa không thiếu một nhịp nào.'
        ],
        excellent: [
          'Nước {san} rất vững vàng và có chiều sâu đấy Bách Lý.',
          'Cậu xử lý vị trí với {san} cực kỳ chín chắn Bách à.'
        ],
        good: [
          'Nước {san} hoàn toàn hợp lý đấy Bách Lý, tuy {best} có thể mở thêm chút áp lực chủ động.',
          'Giữ thế trận gọn gàng với {san} nhé Bách.'
        ],
        book: [
          'Nước {san} chuẩn sách khai cuộc đỉnh cao rồi Bách Lý, sự chuẩn bị rất bài bản.',
          'Book move {san} — nền tảng khai cuộc của cậu rất tốt đấy Bách.'
        ],
        inaccuracy: [
          'Chỗ {san} hơi chệch nhẹ so với nhịp tối ưu Bách Lý à, đi {best} sẽ giữ thế công sắc hơn nhiều.',
          'Một sai số nhỏ ở {san} thôi Bách, nhìn đường mũi tên {best} cậu sẽ thấy ý đồ rõ ngay.'
        ],
        mistake: [
          'Ở nước {san} cậu hơi để tớ giành lại quyền chủ động rồi Bách Lý, lúc đó {best} mới là nước then chốt.',
          'Chỗ {san} hơi mất cân bằng vị trí Bách à, phương án {best} bảo vệ trung tâm chắc hơn hẳn.'
        ],
        miss: [
          'Đáng tiếc quá Bách Lý! Cậu có hẳn cơ hội bứt phá cực lớn với {best} thay vì đi {san}!',
          'Lúc đó tớ đã phải dè chừng nước {best} lắm luôn đấy Bách — tiếc là cậu lại chọn {san} mất rồi.'
        ],
        blunder: [
          'Nước {san} là bước ngoặt đáng tiếc nhất ván rồi Bách Lý. Ở vị trí đó đi {best} mới giữ trọn được thế cờ nhé.',
          'Đừng ngại sai lầm ở {san} Bách à, nhớ kỹ nước sửa {best} là lần tái đấu tới cậu sẽ mạnh hơn hẳn!'
        ]
      }
    }
  ];

  // Track last line index per (idolId, event) so lines never repeat consecutively
  const _lastPicked = new Map();
  const _preloadedIdols = new Set();

  function pickNonRepeating(key, pool) {
    if (!pool || pool.length === 0) return '';
    if (pool.length === 1) return pool[0];
    const prevIdx = _lastPicked.has(key) ? _lastPicked.get(key) : -1;
    let idx = Math.floor(Math.random() * pool.length);
    if (idx === prevIdx) idx = (idx + 1) % pool.length;
    _lastPicked.set(key, idx);
    return pool[idx];
  }

  function getLine(idolId, eventName) {
    const idol = IDOLS.find(i => i.id === idolId) || IDOLS[0];
    const pool = (idol.lines && idol.lines[eventName]) || idol.lines.start;
    return pickNonRepeating(`${idol.id}_${eventName}`, pool);
  }

  function getReviewComment(idolId, classification, moverIsPlayer, san, bestSan) {
    const idol = IDOLS.find(i => i.id === idolId) || IDOLS[0];
    const cls = classification || 'good';

    if (!moverIsPlayer) {
      // Concise authentic self-commentary when reviewing Idol's own move
      const ownMap = {
        brilliant: `Lúc này tớ đi ${san} — một pha thí quân táo bạo để mở đường tấn công đó Bách Lý.`,
        great: `Nước ${san} giúp tớ nắm lại thế chủ động rõ rệt ở giai đoạn này đấy Bách.`,
        best: `Ở đây tớ chọn ${san}, đúng nước mạnh nhất để giữ chặt thế trận.`,
        excellent: `Tớ đi ${san} để duy trì áp lực ổn định lên bàn cờ nhé Bách.`,
        good: `Tớ chọn ${san} khá an toàn, dù thực ra ${bestSan || san} có thể sắc hơn một chút.`,
        book: `Tớ đáp lại bằng nước khai cuộc quen thuộc ${san} nè Bách Lý.`,
        inaccuracy: `À chỗ này tớ đi ${san} hơi lỏng tay chút, đáng ra tớ nên chọn ${bestSan || san} mới chặt.`,
        mistake: `Ở nước ${san} tớ có sơ hở rồi đấy Bách Lý — đúng ra tớ phải đi ${bestSan || san}!`,
        miss: `Lúc đó tớ cũng bỏ lỡ đòn ${bestSan || san} mạnh hơn khi đi ${san} đó Bách.`,
        blunder: `Pha ${san} này tớ sẩy chân thật sự luôn Bách Lý ơi, đáng lẽ phải đi ${bestSan || san}!`
      };
      return ownMap[cls] || `Tớ đã đi ${san} ở lượt này.`;
    }

    const pool = (idol.review && idol.review[cls]) || idol.review.good;
    const raw = pickNonRepeating(`${idol.id}_rev_${cls}`, pool);
    return raw
      .replace(/\{san\}/g, san || '')
      .replace(/\{best\}/g, bestSan || san || '');
  }

  function getPortraitUrl(idolId, pose) {
    const valid = ['neutral', 'greeting', 'thinking', 'victory', 'defeat', 'avatar'];
    const p = valid.includes(pose) ? pose : 'neutral';
    return `assets/idols/${idolId}/${p}.webp`;
  }

  function preloadIdolAssets(idolId) {
    if (_preloadedIdols.has(idolId) || typeof Image === 'undefined') return;
    _preloadedIdols.add(idolId);
    const poses = ['avatar', 'neutral', 'greeting', 'thinking', 'victory', 'defeat'];
    for (const p of poses) {
      const img = new Image();
      img.src = getPortraitUrl(idolId, p);
    }
  }

  function getFallbackPortraitSVG(idol) {
    const initials = idol.name.slice(0, 2).toUpperCase();
    return `data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 300">
        <rect width="240" height="300" rx="16" fill="#2b2926"/>
        <circle cx="120" cy="112" r="54" fill="#3a3732" stroke="${idol.accent}" stroke-width="3"/>
        <path d="M52 268c6-48 36-74 68-74s62 26 68 74z" fill="#3a3732"/>
        <text x="120" y="126" text-anchor="middle" font-family="system-ui,sans-serif" font-size="38" font-weight="700" fill="#f4f3ef">${initials}</text>
      </svg>`
    )}`;
  }

  root.ChessIdols = {
    IDOLS,
    getIdol(id) {
      return IDOLS.find(i => i.id === id) || IDOLS[0];
    },
    getNextIdol(id) {
      const idx = IDOLS.findIndex(i => i.id === id);
      if (idx < 0 || idx >= IDOLS.length - 1) return null;
      return IDOLS[idx + 1];
    },
    getLine,
    getReviewComment,
    getPortraitUrl,
    preloadIdolAssets,
    getFallbackPortraitSVG
  };
})(typeof self !== 'undefined' ? self : this);
