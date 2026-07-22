using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace KTTO.Migrations
{
    /// <inheritdoc />
    public partial class AddLinkAndMaterialType : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Link",
                table: "KnowledgeContents",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "MaterialType",
                table: "KnowledgeContents",
                type: "INTEGER",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Link",
                table: "KnowledgeContents");

            migrationBuilder.DropColumn(
                name: "MaterialType",
                table: "KnowledgeContents");
        }
    }
}
