Nidmegent BLOG CMS 更新ファイル

【追加・変更内容】
- admin-tool.html に「Blog Articles」タブを追加
- admin.js に blogs コレクションの追加・編集・削除処理を追加
- Blog記事のタイトル、カテゴリー、公開日、サムネイルURL、概要、本文を管理可能
- 公開状態が「公開」の記事だけ blog.html に自動表示
- 記事カードから blog/article.html?id=FirestoreドキュメントID を開く
- blog/article.html はFirestoreの記事データを読み込んで詳細を表示

【設置】
ZIP内のファイルをGitHub Pagesの同じ階層構成で配置してください。
admin-tool.html / admin.js / admin.css / blog.html / blog.js / blog.css をルートへ。
blog/article.html は blog フォルダ内へ配置してください。

【Firestore】
新しいコレクション「blogs」を使用します。
管理者は作成・編集・削除可能、公開ページは読み取り可能にしてください。
既存のFirestore Rulesに以下の考え方で blogs ルールを追加し、既存ルールを置き換えないでください。

match /blogs/{blogId} {
  allow read: if resource.data.status == "published" || isAdmin();
  allow create, update, delete: if isAdmin();
}

※上記は既存のadmins/{uid}管理者判定を利用する例です。現在のRulesの構成に合わせて統合してください。
※既存の blog/001.html などの静的記事はそのまま残ります。今回から管理ツールで新規作成した記事はFirestoreのblogsで管理されます。
※Firestoreに旧静的記事を移行する場合は、記事ごとに管理ツールから再登録してください。
\nカテゴリー：TEAM / MEMBER / EVENT / ACTIVITY / UPDATE に対応しています。\n