Nidmegent NEWS 予約公開機能

■ できること
- admin-tool.html の News Articles から記事を事前登録
- 「公開開始日時（予約公開）」に日時を設定
- 指定日時より前はNEWS一覧と記事ページに表示しない
- 指定日時になるとNEWS一覧に自動表示され、記事URLも閲覧可能
- 予約日時を空欄にすれば従来どおり即時公開
- 下書きは公開されません

■ 設置
ZIP内の以下ファイルをGitHub Pagesのルートへ上書きしてください。
admin-tool.html / admin.js / news.html / news-firebase.js / news-article.html / news-article.js

■ Firestore Rules
firestore.rules-snippet.txt の match /news/{newsId} を、既存の match /databases/{database}/documents の中へ追加してください。
既存の isAdmin() を利用します。既存の他コレクションのルールは削除しないでください。
予約公開は指定時刻前の一般読み取りを拒否し、指定時刻到来後に閲覧を許可します。

■ Firestore Index
firestore.indexes.json に予約公開用インデックスを記載しています。
Firebase ConsoleのFirestore Indexesから同じ複合インデックス（news / status ASC / publishAt ASC）を作成してください。
インデックスが作成されるまで、予約公開記事の一覧取得が失敗する場合があります。

■ データ仕様
publishAt: Firestore Timestamp
status: draft / published / scheduled
date: NEWSカードに表示する公開日（既存仕様を維持）
予約日時が未来で、管理画面の公開状態が「公開」の場合は status=scheduled で保存されます。
指定日時が到来した後も status=scheduled のままで問題ありません。公開側が時刻を判定して表示します。
