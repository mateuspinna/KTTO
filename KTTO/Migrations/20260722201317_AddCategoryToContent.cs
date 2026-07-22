using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace KTTO.Migrations
{
    /// <inheritdoc />
    public partial class AddCategoryToContent : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Category",
                table: "KnowledgeContents",
                type: "TEXT",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Category",
                table: "KnowledgeContents");
        }
    }
}
