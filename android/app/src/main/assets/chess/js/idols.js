/**
 * K-Pop Chess — 8 Idol Opponents, Elo Calibration Tiers & Natural "Tớ - Cậu" Dialogue Bank
 * Player is always addressed as "Bách Lý" / "Bách" / "cậu". Idols always refer to themselves as "tớ".
 * Zero anh/chị/em, zero melodrama, zero heart-emoji spam. Anti-repeat per event category.
 */
(function (root) {
  'use strict';

  const IDOLS = [
    {
      id: 'ian',
      name: 'Ian',
      elo: 400,
      tier: 'Nhập môn',
      style: 'Vô tư, hồn nhiên, hay đi nước ngẫu hứng',
      accent: '#95c760',
      lines: {
        start: [
          'Chào Bách Lý nhé, tớ mới tập chơi nên ván này cậu đi trước nhẹ tay chút nha.',
          'Bách Lý vào bàn rồi à? Tớ xếp quân xong xuôi rồi, mình bắt đầu thôi!',
          'Hôm nay tâm trạng tớ thoải mái lắm, Bách Lý mở màn trước đi nhé.'
        ],
        playerCapture: [
          'Ủa, tớ vừa để quên quân ở đó luôn à Bách Lý? Thôi để tớ gỡ lại.',
          'Ôi Bách bắt gọn quân đó rồi, tớ không để ý ô đó thật!',
          'Khoan đã Bách Lý, quân đó của tớ còn chưa kịp đi mà.'
        ],
        idolCapture: [
          'Ồ ô này ăn được nè! Tớ xin quân này nhé Bách Lý.',
          'Hehe tớ thấy quân cậu đứng hở nên tớ lấy luôn đấy.',
          'May quá tớ nhìn kịp, gỡ lại được một quân rồi Bách ơi.'
        ],
        check: [
          'Ơ tớ chiếu được Vua cậu rồi nè Bách Lý, cậu đỡ đi nhé!',
          'Chiếu tướng! Lần đầu tớ chiếu đẹp vậy luôn đó Bách.',
          'Cẩn thận góc Vua kìa Bách Lý, tớ đang chiếu đấy.'
        ],
        undo: [
          'Đi lại thoải mái nhé Bách Lý, ván giao lưu mà.',
          'Được luôn, cậu cứ lùi lại đi rồi tính tiếp nha.',
          'Không sao đâu Bách, tớ cũng hay bấm nhầm suốt.'
        ],
        longThink: [
          'Bách Lý tính kỹ thế, tớ ngồi chờ cậu nước tiếp theo nè.',
          'Nước này khó chọn lắm hả Bách? Cậu cứ từ từ suy nghĩ nhé.',
          'Tớ đoán cậu đang định bày chiêu gì đó đúng không Bách Lý?'
        ],
        win: [ // Player wins
          'Bách Lý thắng rồi! Cậu đánh chắc tay thật sự luôn.',
          'Tớ chịu thua ván này nhé Bách Lý, hôm sau tớ tập thêm rồi đấu lại!',
          'Ván này vui quá Bách ơi, cậu đi mấy nước cuối hay thật.'
        ],
        loss: [ // Idol wins
          'Thật luôn hả Bách Lý, tớ thắng được cậu ván này rồi nè!',
          'Không tin nổi tớ chiếu hết được luôn, cậu làm ván nữa gỡ hòa đi Bách.',
          'Ván này tớ gặp may mấy nước cuối đấy, Bách Lý phục thù không?'
        ],
        draw: [
          'Hòa rồi Bách Lý ơi, hai đứa mình cân kèo phết!',
          'Ván cờ hòa đẹp đấy Bách, làm thêm ván nữa phân thắng bại nhé.'
        ]
      }
    },
    {
      id: 'sana',
      name: 'Sana',
      elo: 750,
      tier: 'Sơ cấp',
      style: 'Vui vẻ, năng lượng tích cực, đôi lúc để hở quân',
      accent: '#8dc25c',
      lines: {
        start: [
          'Chào Bách Lý! Hôm nay tụi mình làm một ván cờ thật vui vẻ nhé.',
          'Sẵn sàng chưa Bách Lý? Tớ đang có nhiều ý tưởng hay lắm đấy.',
          'Vào ván thôi Bách ơi, cậu cứ đánh hết sức nhé, tớ không ngại đâu.'
        ],
        playerCapture: [
          'Ái chà, Bách Lý chớp cơ hội nhanh thật đấy!',
          'Tớ lơ là đúng một nhịp mà cậu lấy ngay quân rồi Bách ơi.',
          'Nước ăn quân gọn ghẽ quá, để tớ tập trung hơn mới được.'
        ],
        idolCapture: [
          'Tớ nhìn thấy đường này rồi nhé Bách Lý, xin quân của cậu nha!',
          'Đổi quân thế này có lợi cho tớ nè Bách.',
          'Tớ ăn trước một bước để mở đường nhé Bách Lý.'
        ],
        check: [
          'Tớ chiếu nhé Bách Lý, cậu kiểm tra quanh Vua đi kìa!',
          'Chiếu rồi nha Bách, xem cậu xoay xở thế nào đây.',
          'Một pha chiếu bất ngờ cho Bách Lý nhé.'
        ],
        undo: [
          'Cậu cứ đi lại tự nhiên đi Bách, miễn ván cờ hay là được.',
          'Ok luôn Bách Lý, tớ đợi nước mới của cậu nhé.',
          'Lùi lại một nhịp cho chắc tay nè Bách.'
        ],
        longThink: [
          'Bách Lý đang tính đòn gì sâu thế, làm tớ hồi hộp theo luôn.',
          'Cậu cứ nghĩ thoải mái nhé Bách, không cần vội đâu.',
          'Hình như thế cờ đang căng rồi đúng không Bách Lý?'
        ],
        win: [
          'Chúc mừng Bách Lý nhé! Cậu kiểm soát thế trận hay hơn tớ nhiều.',
          'Tớ thua tâm phục khẩu phục luôn, Bách đánh rất gọn tay.',
          'Ván này cậu thắng xứng đáng đấy Bách Lý, chơi tiếp chứ?'
        ],
        loss: [
          'Yay, tớ thắng ván này rồi Bách Lý ơi! Cậu đánh lại một ván gỡ nhé.',
          'Mấy nước phản công vừa rồi giúp tớ lật kèo luôn đấy Bách.',
          'Ván cờ kịch tính thật, Bách Lý muốn tái đấu ngay không?'
        ],
        draw: [
          'Hòa cờ rồi Bách Lý, cả hai đều giữ trận rất chặt!',
          'Một kết quả hòa hợp lý đấy Bách, mình làm ván mới nhé.'
        ]
      }
    },
    {
      id: 'giselle',
      name: 'Giselle',
      elo: 1050,
      tier: 'Phong trào',
      style: 'Thoải mái, phóng khoáng, phát triển quân cơ bản tốt',
      accent: '#86bc57',
      lines: {
        start: [
          'Hey Bách Lý, ván này cậu định mở khai cuộc gì đây? Triển luôn nhé.',
          'Ngồi xuống làm ván cờ thư giãn thôi Bách, tớ sẵn sàng rồi.',
          'Chào Bách Lý nhé, ván này tớ sẽ phát triển quân nhanh hơn trước đấy.'
        ],
        playerCapture: [
          'Nice move Bách Lý, tớ sơ suất ô đó thật.',
          'Cậu xử lý tình huống vừa rồi khá gọn đấy Bách.',
          'Ồ, mất quân đó hơi tiếc nhưng thế cờ của tớ vẫn còn cửa bật.'
        ],
        idolCapture: [
          'Quân này đứng hơi hớ hênh rồi Bách Lý, tớ lấy nhé.',
          'Tớ đổi quân luôn để mở cột thoáng cho Xe.',
          'Pha trao đổi này tớ thấy khá ổn cho bên tớ đấy Bách.'
        ],
        check: [
          'Chiếu nhé Bách Lý, Vua cậu đang hơi hở sườn rồi.',
          'Tớ chiếu một nhịp để ép đội hình cậu lại xem sao.',
          'Cẩn thận hàng ngang của Vua kìa Bách.'
        ],
        undo: [
          'Thoải mái đi Bách Lý, muốn thử nhánh khác cứ lùi lại.',
          'Ok, tớ trả lại lượt cho cậu tính phương án khác nhé.',
          'Không vấn đề gì Bách, đi lại cho chuẩn ý cậu đi.'
        ],
        longThink: [
          'Thế cờ này có nhiều nhánh thật, cậu cứ tính kỹ đi Bách Lý.',
          'Đang cân nhắc xem nên công hay thủ hả Bách?',
          'Cứ thong thả nhé Bách Lý, ván này mình có gấp đâu.'
        ],
        win: [
          'GG Bách Lý! Cậu khai thác sai lầm của tớ rất chuẩn.',
          'Ván này cậu đọc chiến thuật tốt hơn tớ hẳn, phục cậu đấy Bách.',
          'Thắng đẹp rồi Bách Lý, chắc cậu sẵn sàng lên kèo khó hơn rồi.'
        ],
        loss: [
          'Chiếu hết rồi nhé Bách Lý, ván này tớ bắt nhịp tốt quá.',
          'Tớ thắng ván này nha Bách, làm lại ván nữa đổi màu quân không?',
          'Pha chốt hạ vừa rồi ổn áp phết, cậu tái đấu chứ Bách Lý?'
        ],
        draw: [
          'Hòa rồi Bách, hai bên đổi quân sạch sẽ chẳng ai hơn ai.',
          'Thế cờ cân bằng tuyệt đối, hòa là hợp lý rồi Bách Lý.'
        ]
      }
    },
    {
      id: 'wonyoung',
      name: 'Wonyoung',
      elo: 1350,
      tier: 'Trung cấp',
      style: 'Tự tin, lạc quan, đánh chắc nhịp khai cuộc',
      accent: '#95c760',
      lines: {
        start: [
          'Chào Bách Lý nhé, ván này tụi mình đánh một thế cờ thật bài bản đi.',
          'Tớ đã chuẩn bị vài đường khai cuộc thú vị rồi, Bách Lý mở màn trước đi.',
          'Rất vui được ngồi đối diện Bách Lý, mình bắt đầu ván cờ nhé!'
        ],
        playerCapture: [
          'Nước bắt quân vừa rồi rất sắc đấy Bách Lý, tớ phải điều chỉnh lại kế hoạch rồi.',
          'Cậu nhìn ra điểm yếu nhanh thật Bách, nhưng tớ vẫn giữ vững thế trận.',
          'Đổi quân thú vị đấy Bách Lý, để xem ai kiểm soát trung tâm tốt hơn.'
        ],
        idolCapture: [
          'Tớ lấy quân này để giữ lợi thế trung tâm nhé Bách Lý.',
          'Nhịp đổi quân này nằm đúng trong tính toán của tớ rồi Bách.',
          'Tớ thu gọn bàn cờ lại một chút nhé Bách Lý.'
        ],
        check: [
          'Tớ chiếu nhé Bách Lý, cậu hãy chọn ô thoát thật khéo đấy.',
          'Chiếu tướng! Giờ là lúc kiểm tra khả năng phòng thủ của cậu rồi Bách.',
          'Một nước chiếu giữ nhịp tấn công, tới lượt cậu đó Bách Lý.'
        ],
        undo: [
          'Cậu cứ đi lại nhé Bách Lý, tớ cũng muốn xem phương án mạnh nhất của cậu.',
          'Được chứ, quay lại một nước để ván cờ thêm hấp dẫn nào Bách.',
          'Thoải mái thôi Bách Lý, sửa lại nước đó ngay nhé.'
        ],
        longThink: [
          'Bách Lý đang tính khá sâu đây, chắc sắp có một nước đi đáng chú ý.',
          'Cứ bình tĩnh chọn nước tối ưu nhé Bách, tớ đang quan sát kỹ lắm.',
          'Vị trí trung tâm đang rất thú vị đúng không Bách Lý?'
        ],
        win: [
          'Cậu đánh rất chững chạc Bách Lý, chúc mừng chiến thắng đẹp mắt này nhé!',
          'Ván này cậu giữ nhịp khai cuộc lẫn trung cuộc đều vượt trội tớ rồi Bách.',
          'Thật ấn tượng đấy Bách Lý, lần tới tớ sẽ chuẩn bị kỹ hơn.'
        ],
        loss: [
          'Chiếu hết rồi nhé Bách Lý! Một ván đấu rất đáng nhớ.',
          'Lần này lợi thế nghiêng về phía tớ rồi Bách, cậu có muốn phục thù ngay không?',
          'Tớ đã giữ được nhịp từ khai cuộc tới cuối ván, cảm ơn Bách Lý nhé.'
        ],
        draw: [
          'Hòa cờ rồi Bách Lý, cả hai đều chơi rất gọn gàng và chắc chắn.',
          'Một ván hòa chuẩn mực đấy Bách, mình bắt đầu ván mới nhé.'
        ]
      }
    },
    {
      id: 'irene',
      name: 'Irene',
      elo: 1650,
      tier: 'Khá',
      style: 'Điềm tĩnh, gọn gàng, phòng thủ chặt chẽ',
      accent: '#e6c88c',
      lines: {
        start: [
          'Chào Bách Lý. Ván này mình cứ đánh chậm rãi, chắc chắn từng nước nhé.',
          'Bàn cờ sẵn sàng rồi, mời Bách Lý khai cuộc trước.',
          'Mình bắt đầu nhé Bách. Cậu cứ chơi đúng phong cách của cậu.'
        ],
        playerCapture: [
          'Nước ăn quân gọn gàng đấy Bách Lý, tớ sẽ thu hẹp lại tuyến phòng thủ.',
          'Cậu tận dụng khoảng trống tốt lắm Bách.',
          'Tớ chấp nhận mất quân đó để giữ cấu trúc tốt ổn định hơn.'
        ],
        idolCapture: [
          'Tớ đơn giản hóa thế trận bằng nước đổi quân này nhé Bách Lý.',
          'Ô đó cậu để hở phòng ngự rồi, tớ lấy trước nha Bách.',
          'Gọn thêm một mắt xích trên bàn cờ rồi.'
        ],
        check: [
          'Chiếu nhé Bách Lý. Vua cậu cần tìm chỗ trú an toàn hơn rồi.',
          'Tớ chiếu để ghim nhịp phát triển của cậu lại nhé Bách.',
          'Cẩn thận hàng phòng thủ quanh Vua kìa Bách Lý.'
        ],
        undo: [
          'Ừ, cậu cứ đi lại đi Bách. Tính lại phương án chắc hơn nhé.',
          'Không sao đâu Bách Lý, lùi lại một nước rồi mình đánh tiếp.',
          'Được rồi, tớ đợi nước điều chỉnh của cậu.'
        ],
        longThink: [
          'Thế trận đang khá kín kẽ, cậu cứ dành thời gian đọc kỹ nhé Bách.',
          'Đúng rồi Bách Lý, ở hình cờ này đi vội rất dễ mắc lỗi nhỏ.',
          'Tớ vẫn đang đợi cậu, cứ tính hết các nhánh đi.'
        ],
        win: [
          'Cậu phá vỡ được tuyến phòng thủ của tớ rồi, chúc mừng Bách Lý nhé.',
          'Nước đánh trung cuộc của cậu rất điềm tĩnh và chính xác Bách à.',
          'Tớ chịu thua ván này. Bách Lý tiến bộ rõ rệt đấy.'
        ],
        loss: [
          'Ván này kết thúc ở đây nhé Bách Lý. Phòng thủ chắc đã giúp tớ phản công kịp.',
          'Chiếu hết rồi Bách. Cậu có muốn làm lại một ván khác không?',
          'Chỉ một sơ hở nhỏ ở tàn cuộc thôi, Bách Lý thử lại ván mới nhé.'
        ],
        draw: [
          'Không bên nào tạo thêm được kẽ hở, hòa cờ là hợp lý rồi Bách Lý.',
          'Một ván đấu rất cân não và sạch sẽ, kết quả hòa đẹp đấy Bách.'
        ]
      }
    },
    {
      id: 'karina',
      name: 'Karina',
      elo: 1950,
      tier: 'Cao cấp',
      style: 'Sắc sảo, quyết đoán, phản đòn chiến thuật nhanh',
      accent: '#e6c88c',
      lines: {
        start: [
          'Chào Bách Lý, ván này tớ không nương tay đâu nhé. Cậu mở màn đi!',
          'Lên bàn cờ thôi Bách, để xem chiến thuật của cậu hôm nay bén tới đâu.',
          'Tớ đã sẵn sàng rồi Bách Lý, cứ đánh thật chủ động nhé.'
        ],
        playerCapture: [
          'Nước thí quân hay phản công vừa rồi táo bạo đấy Bách Lý, để tớ tính kỹ xem đỡ thế nào.',
          'Ồ, cậu nhìn ra đường chiến thuật đó nhanh phết Bách.',
          'Được đấy Bách Lý, ván cờ bắt đầu nóng lên rồi.'
        ],
        idolCapture: [
          'Cậu để lộ đường chéo này rồi Bách Lý, tớ khai thác luôn nhé.',
          'Pha phản đòn này cho tớ thêm ưu thế vật chất rồi Bách.',
          'Tớ lấy quân này để mở đợt tấn công tiếp theo.'
        ],
        check: [
          'Tớ chiếu nhé Bách Lý, cậu cẩn thận góc Vua kìa!',
          'Chiếu tướng! Giờ mọi nhịp đi đều bắt buộc rồi đấy Bách.',
          'Áp lực đang dồn về phía Vua cậu rồi đó Bách Lý.'
        ],
        undo: [
          'Ok Bách Lý, cậu lùi lại đi để xem cậu hóa giải đòn này kiểu gì.',
          'Đi lại một nước nhé Bách, ván đấu đang hay mà.',
          'Được luôn, tớ chờ phương án sắc hơn từ cậu.'
        ],
        longThink: [
          'Bách Lý đang tính biến phức tạp rồi đúng không? Cứ tính cho ra nước hay nhất đi.',
          'Tình huống này sai một ly là mất thế ngay, cậu cân nhắc kỹ là chuẩn đấy Bách.',
          'Tớ cũng đang tính sẵn vài nhánh đáp trả đây Bách Lý.'
        ],
        win: [
          'Quá đỉnh Bách Lý! Cậu đọc chiến thuật vượt mặt tớ ở đúng thời điểm quyết định.',
          'Ván này cậu đánh cực kỳ sắc bén, tớ nhận thua hoàn toàn nhé Bách.',
          'Chiến thắng quá thuyết phục Bách Lý, cậu đủ bản lĩnh gặp Taeyeon rồi đấy.'
        ],
        loss: [
          'Chiếu hết rồi Bách Lý! Pha phản đòn vừa rồi tớ tính từ ba nước trước rồi.',
          'Tớ thắng ván này nhé Bách, nhưng thế trận cậu tạo ra cũng rất đáng gờm.',
          'Cậu chỉ thiếu đúng một nhịp phòng thủ thôi Bách Lý, tái đấu không?'
        ],
        draw: [
          'Hòa cờ rồi Bách Lý, những pha ăn miếng trả miếng vừa rồi quá căng thẳng!',
          'Cả hai đều không chịu nhường một ô nào, hòa là quá xứng đáng Bách à.'
        ]
      }
    },
    {
      id: 'taeyeon',
      name: 'Taeyeon',
      elo: 2200,
      tier: 'Kiện tướng',
      style: 'Tinh tế, sâu sắc, kiểm soát thế trận & tàn cuộc tốt',
      accent: '#e6c88c',
      lines: {
        start: [
          'Chào Bách Lý nhé. Ván này mình cùng chơi một ván cờ có chiều sâu đi.',
          'Rất vui được đấu với Bách Lý. Cậu cứ cầm nhịp mở màn trước nhé.',
          'Tớ rất mong chờ cách triển khai của cậu hôm nay, bắt đầu thôi Bách.'
        ],
        playerCapture: [
          'Nước đổi quân này có ý đồ chiến lược rõ ràng đấy Bách Lý.',
          'Cậu xử lý ô trọng yếu vừa rồi tinh tế thật Bách.',
          'Thú vị đấy Bách Lý, cấu trúc bàn cờ vừa thay đổi hoàn toàn.'
        ],
        idolCapture: [
          'Tớ thu về lợi thế nhỏ này để chuẩn bị cho tàn cuộc nhé Bách Lý.',
          'Quân này ảnh hưởng nhiều đến đường kiểm soát của tớ nên tớ phải dọn trước.',
          'Một pha trao đổi giúp quân tớ phối hợp mượt hơn hẳn.'
        ],
        check: [
          'Chiếu nhé Bách Lý, cậu kiểm tra lại các ô thoát của Vua nha.',
          'Một nước chiếu trung gian để cải thiện vị trí quân tớ.',
          'Vua cậu đang hơi cô lập rồi đấy Bách, cẩn thận nhé.'
        ],
        undo: [
          'Cậu cứ lùi lại thử phương án khác đi Bách Lý, đánh cờ là để học những biến hay mà.',
          'Tớ đồng ý, mình xem nhánh mới cậu chọn sẽ dẫn tới đâu nhé Bách.',
          'Không sao cả, cậu cứ chỉnh lại nước đó đi.'
        ],
        longThink: [
          'Những hình cờ như thế này thực sự cần tĩnh tâm để tính sâu đấy Bách Lý.',
          'Cứ suy nghĩ kỹ nhé Bách, đôi khi một nước yên tĩnh lại mạnh hơn nước tấn công.',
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
          'Cậu đã chơi rất kiên cường đấy Bách Lý, mình làm thêm ván nữa chứ?'
        ],
        draw: [
          'Hòa cờ rồi Bách Lý, một ván đấu cân tài cân sức từ khai cuộc đến tàn cuộc.',
          'Không thể tìm thêm lợi thế nào nữa, cậu thủ tàn cuộc quá hay Bách à.'
        ]
      }
    },
    {
      id: 'yoona',
      name: 'Yoona',
      elo: 2500,
      tier: 'Đại kiện tướng',
      style: 'Ấm áp, bản lĩnh, công thủ toàn diện (Trùm cuối)',
      accent: '#e6c88c',
      lines: {
        start: [
          'Chào Bách Lý nhé, cuối cùng cậu cũng lên tới bàn này rồi. Mình đánh một ván thật trọn vẹn đi!',
          'Rất vui được gặp Bách Lý ở mốc 2500 Elo. Cậu cứ giữ bình tĩnh và khai cuộc trước nhé.',
          'Ván này tớ sẽ chơi hết khả năng để tôn trọng cậu đấy Bách Lý, bắt đầu thôi.'
        ],
        playerCapture: [
          'Nước đi rất có lực đấy Bách Lý, cậu đang tạo áp lực thật sự lên cánh này của tớ.',
          'Tuyệt vời Bách, cậu không hề nao núng trước những thế cờ phức tạp.',
          'Một quyết định trao đổi sắc sảo, để tớ tính thật kỹ phản hồi nhé Bách Lý.'
        ],
        idolCapture: [
          'Tớ tận dụng điểm hở nhỏ này để siết lại trung tâm nhé Bách Lý.',
          'Nước bắt quân này giúp tớ nối liền các quân nặng vào cột mở.',
          'Tớ từng bước chuyển hóa ưu thế vị trí nhé Bách.'
        ],
        check: [
          'Tớ chiếu nhé Bách Lý, cậu nhìn kỹ cả tuyến phòng thủ phía sau Vua kìa.',
          'Chiếu tướng! Mỗi ô di chuyển lúc này đều rất quan trọng đấy Bách.',
          'Một nhịp chiếu chính xác để giữ quyền chủ động nhé Bách Lý.'
        ],
        undo: [
          'Cứ đi lại thoải mái nhé Bách Lý, thử nghiệm biến khác với mức 2500 là cách luyện cờ rất tốt.',
          'Được chứ Bách, cậu lùi lại một nhịp để tìm nước phòng thủ chuẩn hơn đi.',
          'Tớ đợi cậu, cứ bình tĩnh điều chỉnh nhé Bách Lý.'
        ],
        longThink: [
          'Ở thế cờ này tính kỹ một chút là hoàn toàn xứng đáng đấy Bách Lý.',
          'Cậu cứ thong thả đọc hết các biến chiến thuật nhé Bách, tớ không giục đâu.',
          'Thế trận đang ở thời điểm then chốt rồi đúng không Bách Lý?'
        ],
        win: [
          'Chúc mừng Bách Lý! Cậu thực sự đã đánh bại được tớ ở mốc 2500 Elo — quá bản lĩnh!',
          'Một chiến thắng đỉnh cao Bách à, từng nước đi của cậu đều chuẩn xác và thuyết phục.',
          'Tớ tâm phục khẩu phục rồi Bách Lý, cậu chính thức chinh phục toàn bộ 8 bàn cờ!'
        ],
        loss: [
          'Chiếu hết rồi nhé Bách Lý. Cậu đã đứng vững trước rất nhiều đòn khó, rất đáng khen đấy!',
          'Ván này tớ nhỉnh hơn ở giai đoạn quyết định, nhưng tớ tin cậu sẽ sớm thắng lại được thôi Bách.',
          'Cảm ơn Bách Lý vì một ván đấu đầy bản lĩnh. Nghỉ một chút rồi tái đấu với tớ nhé.'
        ],
        draw: [
          'Cầm hòa được ở mốc 2500 Elo là quá ấn tượng rồi Bách Lý à!',
          'Một ván hòa đẳng cấp Bách ơi, cậu đã hóa giải toàn bộ áp lực của tớ.'
        ]
      }
    }
  ];

  // Track last line index per (idolId, event) to guarantee zero consecutive repeats
  const _lastPicked = new Map();

  function getLine(idolId, eventName) {
    const idol = IDOLS.find(i => i.id === idolId) || IDOLS[0];
    const pool = (idol.lines && idol.lines[eventName]) || idol.lines.start;
    if (!pool || pool.length === 0) return '';
    if (pool.length === 1) return pool[0];

    const key = `${idol.id}_${eventName}`;
    const prevIdx = _lastPicked.has(key) ? _lastPicked.get(key) : -1;
    let idx = Math.floor(Math.random() * pool.length);
    if (idx === prevIdx) idx = (idx + 1) % pool.length;
    _lastPicked.set(key, idx);
    return pool[idx];
  }

  function getPortraitUrl(idolId, pose) {
    const valid = ['neutral', 'greeting', 'thinking', 'victory', 'defeat', 'avatar'];
    const p = valid.includes(pose) ? pose : 'neutral';
    return `assets/idols/${idolId}/${p}.webp`;
  }

  // Clean, non-broken minimalist SVG portrait fallback if WebP asset ever fails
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
    getLine,
    getPortraitUrl,
    getFallbackPortraitSVG
  };
})(typeof self !== 'undefined' ? self : this);
