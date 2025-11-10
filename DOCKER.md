# Docker Setup for FE client Oliolishop

## 🚀 Quick Start

### Cách 1: Dùng Docker Compose (Khuyến nghị)

```bash
# Build và chạy container
docker-compose up -d

# Xem logs
docker-compose logs -f

# Dừng container
docker-compose down
```

### Cách 2: Dùng Docker commands

```bash
# Build image
docker build -t fe-client-oliolishop .

# Chạy container
docker run -d -p 4202:80 --name fe-client-oliolishop fe-client-oliolishop

# Xem logs
docker logs -f fe-client-oliolishop

# Dừng container
docker stop fe-client-oliolishop

# Xóa container
docker rm fe-client-oliolishop
```

## 🌐 Truy cập ứng dụng

Sau khi container chạy, truy cập: **http://localhost:4202**

## 📝 Lưu ý

- Container sử dụng **Nginx Alpine** để serve ứng dụng → Nhẹ và nhanh
- Port mặc định: **4202** (có thể thay đổi trong `docker-compose.yml`)
- Image được build với **multi-stage** → Kích thước nhỏ (~50MB)
- Tất cả dependencies đã được cài trong image → Không cần cài lại

## 🔧 Customize

### Thay đổi port

Sửa file `docker-compose.yml`:

```yaml
ports:
  - '8080:80' # Thay 4202 thành 8080
```

### Rebuild image sau khi thay đổi code

```bash
docker-compose up -d --build
```

## 🐛 Troubleshooting

### Container không start

```bash
# Kiểm tra logs
docker-compose logs

# Kiểm tra port đã được sử dụng chưa
netstat -ano | findstr :4202
```

### Xóa image và rebuild

```bash
docker-compose down --rmi all
docker-compose up -d --build
```
