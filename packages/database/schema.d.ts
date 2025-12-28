/**
 * Pixelflare CDN - Drizzle Schema
 *
 * D1 database schema definition using Drizzle ORM.
 */
import type { InferSelectModel, InferInsertModel } from 'drizzle-orm';
export declare const users: import('drizzle-orm/sqlite-core').SQLiteTableWithColumns<{
  name: 'users';
  schema: undefined;
  columns: {
    owner: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'owner';
        tableName: 'users';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: true;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    cf_sub: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'cf_sub';
        tableName: 'users';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    display_name: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'display_name';
        tableName: 'users';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    email: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'email';
        tableName: 'users';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    plan_tier: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'plan_tier';
        tableName: 'users';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: true;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    created_at: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'created_at';
        tableName: 'users';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    updated_at: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'updated_at';
        tableName: 'users';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
  };
  dialect: 'sqlite';
}>;
export declare const albums: import('drizzle-orm/sqlite-core').SQLiteTableWithColumns<{
  name: 'albums';
  schema: undefined;
  columns: {
    owner: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'owner';
        tableName: 'albums';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    album_slug: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'album_slug';
        tableName: 'albums';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    title: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'title';
        tableName: 'albums';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    description: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'description';
        tableName: 'albums';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    created_at: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'created_at';
        tableName: 'albums';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    updated_at: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'updated_at';
        tableName: 'albums';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
  };
  dialect: 'sqlite';
}>;
export declare const images: import('drizzle-orm/sqlite-core').SQLiteTableWithColumns<{
  name: 'images';
  schema: undefined;
  columns: {
    id: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'id';
        tableName: 'images';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: true;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    owner: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'owner';
        tableName: 'images';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    filename: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'filename';
        tableName: 'images';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    album_slug: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'album_slug';
        tableName: 'images';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    content_type: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'content_type';
        tableName: 'images';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    size_bytes: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'size_bytes';
        tableName: 'images';
        dataType: 'number';
        columnType: 'SQLiteInteger';
        data: number;
        driverParam: number;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: undefined;
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    width: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'width';
        tableName: 'images';
        dataType: 'number';
        columnType: 'SQLiteInteger';
        data: number;
        driverParam: number;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: undefined;
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    height: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'height';
        tableName: 'images';
        dataType: 'number';
        columnType: 'SQLiteInteger';
        data: number;
        driverParam: number;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: undefined;
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    alt: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'alt';
        tableName: 'images';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    is_private: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'is_private';
        tableName: 'images';
        dataType: 'number';
        columnType: 'SQLiteInteger';
        data: number;
        driverParam: number;
        notNull: true;
        hasDefault: true;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: undefined;
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    strip_metadata: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'strip_metadata';
        tableName: 'images';
        dataType: 'number';
        columnType: 'SQLiteInteger';
        data: number;
        driverParam: number;
        notNull: true;
        hasDefault: true;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: undefined;
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    nsfw: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'nsfw';
        tableName: 'images';
        dataType: 'number';
        columnType: 'SQLiteInteger';
        data: number;
        driverParam: number;
        notNull: true;
        hasDefault: true;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: undefined;
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    license: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'license';
        tableName: 'images';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: true;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    visibility: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'visibility';
        tableName: 'images';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: true;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    expiration_date: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'expiration_date';
        tableName: 'images';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    uploaded: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'uploaded';
        tableName: 'images';
        dataType: 'number';
        columnType: 'SQLiteInteger';
        data: number;
        driverParam: number;
        notNull: true;
        hasDefault: true;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: undefined;
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    variants_ready: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'variants_ready';
        tableName: 'images';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: true;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    deleted_at: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'deleted_at';
        tableName: 'images';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    created_at: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'created_at';
        tableName: 'images';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    updated_at: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'updated_at';
        tableName: 'images';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    last_accessed_at: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'last_accessed_at';
        tableName: 'images';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    backup_status: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'backup_status';
        tableName: 'images';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: true;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    backup_synced_at: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'backup_synced_at';
        tableName: 'images';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    backup_s3_key: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'backup_s3_key';
        tableName: 'images';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    backup_error: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'backup_error';
        tableName: 'images';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
  };
  dialect: 'sqlite';
}>;
export declare const tags: import('drizzle-orm/sqlite-core').SQLiteTableWithColumns<{
  name: 'tags';
  schema: undefined;
  columns: {
    owner: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'owner';
        tableName: 'tags';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    tag_slug: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'tag_slug';
        tableName: 'tags';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    description: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'description';
        tableName: 'tags';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    color: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'color';
        tableName: 'tags';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    created_at: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'created_at';
        tableName: 'tags';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    updated_at: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'updated_at';
        tableName: 'tags';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
  };
  dialect: 'sqlite';
}>;
export declare const imageTags: import('drizzle-orm/sqlite-core').SQLiteTableWithColumns<{
  name: 'image_tags';
  schema: undefined;
  columns: {
    image_id: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'image_id';
        tableName: 'image_tags';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    owner: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'owner';
        tableName: 'image_tags';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    tag_slug: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'tag_slug';
        tableName: 'image_tags';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
  };
  dialect: 'sqlite';
}>;
export declare const favourites: import('drizzle-orm/sqlite-core').SQLiteTableWithColumns<{
  name: 'favourites';
  schema: undefined;
  columns: {
    owner: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'owner';
        tableName: 'favourites';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    image_id: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'image_id';
        tableName: 'favourites';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    created_at: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'created_at';
        tableName: 'favourites';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
  };
  dialect: 'sqlite';
}>;
export declare const imageAi: import('drizzle-orm/sqlite-core').SQLiteTableWithColumns<{
  name: 'image_ai';
  schema: undefined;
  columns: {
    owner: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'owner';
        tableName: 'image_ai';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    image_id: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'image_id';
        tableName: 'image_ai';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    analyzed_at: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'analyzed_at';
        tableName: 'image_ai';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    labels_json: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'labels_json';
        tableName: 'image_ai';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    label_scores_json: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'label_scores_json';
        tableName: 'image_ai';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    caption: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'caption';
        tableName: 'image_ai';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    colors_json: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'colors_json';
        tableName: 'image_ai';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    nsfw_score: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'nsfw_score';
        tableName: 'image_ai';
        dataType: 'number';
        columnType: 'SQLiteReal';
        data: number;
        driverParam: number;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: undefined;
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    nsfw_flagged: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'nsfw_flagged';
        tableName: 'image_ai';
        dataType: 'number';
        columnType: 'SQLiteInteger';
        data: number;
        driverParam: number;
        notNull: true;
        hasDefault: true;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: undefined;
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    model_version: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'model_version';
        tableName: 'image_ai';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    processing_time_ms: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'processing_time_ms';
        tableName: 'image_ai';
        dataType: 'number';
        columnType: 'SQLiteInteger';
        data: number;
        driverParam: number;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: undefined;
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
  };
  dialect: 'sqlite';
}>;
export declare const apiKeys: import('drizzle-orm/sqlite-core').SQLiteTableWithColumns<{
  name: 'api_keys';
  schema: undefined;
  columns: {
    key_id: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'key_id';
        tableName: 'api_keys';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: true;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    owner: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'owner';
        tableName: 'api_keys';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    key_hash: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'key_hash';
        tableName: 'api_keys';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    name: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'name';
        tableName: 'api_keys';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    scopes: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'scopes';
        tableName: 'api_keys';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    created_at: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'created_at';
        tableName: 'api_keys';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    expires_at: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'expires_at';
        tableName: 'api_keys';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    revoked_at: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'revoked_at';
        tableName: 'api_keys';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    last_used_at: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'last_used_at';
        tableName: 'api_keys';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    allowed_ips: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'allowed_ips';
        tableName: 'api_keys';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
  };
  dialect: 'sqlite';
}>;
export declare const userBackupConfigs: import('drizzle-orm/sqlite-core').SQLiteTableWithColumns<{
  name: 'user_backup_configs';
  schema: undefined;
  columns: {
    owner: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'owner';
        tableName: 'user_backup_configs';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: true;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    enabled: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'enabled';
        tableName: 'user_backup_configs';
        dataType: 'number';
        columnType: 'SQLiteInteger';
        data: number;
        driverParam: number;
        notNull: true;
        hasDefault: true;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: undefined;
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    s3_endpoint: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 's3_endpoint';
        tableName: 'user_backup_configs';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    s3_region: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 's3_region';
        tableName: 'user_backup_configs';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    s3_bucket: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 's3_bucket';
        tableName: 'user_backup_configs';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    s3_path_prefix: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 's3_path_prefix';
        tableName: 'user_backup_configs';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: true;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    s3_access_key_id_hash: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 's3_access_key_id_hash';
        tableName: 'user_backup_configs';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    last_tested_at: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'last_tested_at';
        tableName: 'user_backup_configs';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    test_status: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'test_status';
        tableName: 'user_backup_configs';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    created_at: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'created_at';
        tableName: 'user_backup_configs';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    updated_at: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'updated_at';
        tableName: 'user_backup_configs';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    last_sync_at: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'last_sync_at';
        tableName: 'user_backup_configs';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
  };
  dialect: 'sqlite';
}>;
export declare const imageAliases: import('drizzle-orm/sqlite-core').SQLiteTableWithColumns<{
  name: 'image_aliases';
  schema: undefined;
  columns: {
    alias_owner: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'alias_owner';
        tableName: 'image_aliases';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    alias_album_slug: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'alias_album_slug';
        tableName: 'image_aliases';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    alias_filename: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'alias_filename';
        tableName: 'image_aliases';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    image_id: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'image_id';
        tableName: 'image_aliases';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    created_at: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'created_at';
        tableName: 'image_aliases';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
  };
  dialect: 'sqlite';
}>;
export declare const auditLogs: import('drizzle-orm/sqlite-core').SQLiteTableWithColumns<{
  name: 'audit_logs';
  schema: undefined;
  columns: {
    id: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'id';
        tableName: 'audit_logs';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: true;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    owner: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'owner';
        tableName: 'audit_logs';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    created_at: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'created_at';
        tableName: 'audit_logs';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    action: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'action';
        tableName: 'audit_logs';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    resource_type: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'resource_type';
        tableName: 'audit_logs';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    resource_id: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'resource_id';
        tableName: 'audit_logs';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    status: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'status';
        tableName: 'audit_logs';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: true;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    affected_count: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'affected_count';
        tableName: 'audit_logs';
        dataType: 'number';
        columnType: 'SQLiteInteger';
        data: number;
        driverParam: number;
        notNull: true;
        hasDefault: true;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: undefined;
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
    metadata: import('drizzle-orm/sqlite-core').SQLiteColumn<
      {
        name: 'metadata';
        tableName: 'audit_logs';
        dataType: 'string';
        columnType: 'SQLiteText';
        data: string;
        driverParam: string;
        notNull: false;
        hasDefault: false;
        isPrimaryKey: false;
        isAutoincrement: false;
        hasRuntimeDefault: false;
        enumValues: [string, ...string[]];
        baseColumn: never;
        identity: undefined;
        generated: undefined;
      },
      object
    >;
  };
  dialect: 'sqlite';
}>;
/**
 * Inferred types from Drizzle schema
 * - Select types: for reading from database
 * - Insert types: for inserting into database
 */
export type User = InferSelectModel<typeof users>;
export type NewUser = InferInsertModel<typeof users>;
export type Album = InferSelectModel<typeof albums>;
export type NewAlbum = InferInsertModel<typeof albums>;
export type Image = InferSelectModel<typeof images>;
export type NewImage = InferInsertModel<typeof images>;
export type Tag = InferSelectModel<typeof tags>;
export type NewTag = InferInsertModel<typeof tags>;
export type ImageTag = InferSelectModel<typeof imageTags>;
export type NewImageTag = InferInsertModel<typeof imageTags>;
export type Favourite = InferSelectModel<typeof favourites>;
export type NewFavourite = InferInsertModel<typeof favourites>;
export type ImageAi = InferSelectModel<typeof imageAi>;
export type NewImageAi = InferInsertModel<typeof imageAi>;
export type ApiKey = InferSelectModel<typeof apiKeys>;
export type NewApiKey = InferInsertModel<typeof apiKeys>;
export type ImageAlias = InferSelectModel<typeof imageAliases>;
export type NewImageAlias = InferInsertModel<typeof imageAliases>;
export type UserBackupConfig = InferSelectModel<typeof userBackupConfigs>;
export type NewUserBackupConfig = InferInsertModel<typeof userBackupConfigs>;
export type AuditLog = InferSelectModel<typeof auditLogs>;
export type NewAuditLog = InferInsertModel<typeof auditLogs>;
/**
 * Helper type to convert SQLite integer boolean fields to TypeScript booleans
 * SQLite stores booleans as 0 (false) or 1 (true)
 */
type ConvertIntToBool<T, K extends keyof T> = Omit<T, K> & {
  [P in K]: T[P] extends number | null ? boolean : never;
};
/**
 * Image type with boolean fields converted from SQLite integers
 * Use this for API responses and application logic
 */
export type ImageWithBooleans = ConvertIntToBool<
  Image,
  'is_private' | 'strip_metadata' | 'nsfw' | 'uploaded'
>;
export {};
