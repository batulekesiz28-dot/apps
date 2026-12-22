module goz-exe

go 1.24

require (
	golang.org/x/sys v0.30.0
	toplanti-exe v0.0.0
)

require github.com/jchv/go-winloader v0.0.0-20250406163304-c1995be93bd1 // indirect

replace toplanti-exe => ../toplanti-exe
